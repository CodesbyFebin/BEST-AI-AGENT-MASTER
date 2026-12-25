#!/usr/bin/env node
/**
 * Independent verifier for a Studio execution receipt.
 *
 *   node scripts/verify-execution-receipt.mjs <receipt.json>
 *
 * It checks, without trusting the runner:
 *   - the receipt digest recomputes from the receipt body
 *   - outputDigest recomputes from the steps
 *   - the signing identity is a registered execution-receipt key that is not revoked
 *   - the Ed25519 signature is valid for that digest
 *
 * It does NOT re-run the workflow and does NOT claim the catalog records are
 * accurate — a valid receipt says: these steps resolved to these records, under
 * these limits, and nothing changed since signing.
 */

import { readFileSync } from "node:fs";
import { createHash, createPublicKey, verify } from "node:crypto";

const ROOT = new URL("..", import.meta.url);

const stableStringify = (value) => {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
};
const sha256 = (text) => `sha256:${createHash("sha256").update(text).digest("hex")}`;

const BODY_FIELDS = [
  "schemaVersion",
  "workflowId",
  "workflowName",
  "workflowDigest",
  "catalogDigest",
  "runner",
  "permissions",
  "startedAt",
  "finishedAt",
  "steps",
  "outputDigest"
];

export function verifyReceipt(receipt, keyHistory) {
  const errors = [];
  if (!receipt || typeof receipt !== "object") return ["receipt is not an object"];

  const body = {};
  for (const field of BODY_FIELDS) body[field] = receipt[field];
  const recomputed = sha256(stableStringify(body));
  if (recomputed !== receipt.receiptDigest) errors.push("receiptDigest does not recompute from the body");

  if (typeof receipt.catalogDigest !== "string" || !/^sha256:[0-9a-f]{64}$/.test(receipt.catalogDigest)) {
    errors.push("catalogDigest is missing or malformed");
  }

  if (Array.isArray(receipt.steps)) {
    const outputDigest = sha256(stableStringify(receipt.steps));
    if (outputDigest !== receipt.outputDigest) errors.push("outputDigest does not recompute from the steps");
  } else {
    errors.push("receipt has no steps array");
  }

  if (!receipt.signingIdentity) {
    errors.push("receipt is unsigned");
    return errors;
  }

  const entry = (keyHistory.keys ?? []).find(
    (key) => key.keyId === receipt.signingIdentity && key.purpose === "execution-receipt"
  );
  if (!entry) {
    errors.push(`signing identity ${receipt.signingIdentity} is not a registered execution-receipt key`);
    return errors;
  }
  if (entry.status === "revoked") errors.push(`signing identity ${receipt.signingIdentity} is revoked`);

  try {
    const publicKey = createPublicKey({
      key: {
        kty: "OKP",
        crv: "Ed25519",
        x: Buffer.from(entry.publicKey, "base64").toString("base64url")
      },
      format: "jwk"
    });
    const ok = verify(null, Buffer.from(receipt.receiptDigest), publicKey, Buffer.from(receipt.signature ?? "", "base64"));
    if (!ok) errors.push("signature is invalid for receiptDigest");
  } catch (error) {
    errors.push(`signature check failed: ${error instanceof Error ? error.message : String(error)}`);
  }

  return errors;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = process.argv[2];
  if (!file) {
    console.error("Usage: node scripts/verify-execution-receipt.mjs <receipt.json>");
    process.exitCode = 2;
  } else {
    const receipt = JSON.parse(readFileSync(file, "utf8"));
    const keyHistory = JSON.parse(readFileSync(new URL("data/proof-key-history.json", ROOT), "utf8"));
    const errors = verifyReceipt(receipt, keyHistory);
    if (errors.length) {
      for (const error of errors) console.error(`FAIL ${error}`);
      process.exitCode = 1;
    } else {
      console.log(`receipt verified: ${receipt.steps.length} step(s), signed by ${receipt.signingIdentity}, digest ${receipt.receiptDigest}`);
    }
  }
}
