#!/usr/bin/env node
/**
 * Versioned signed evidence envelopes.
 *
 *   node scripts/evidence-envelopes.mjs --report
 *   node scripts/evidence-envelopes.mjs --generate [--key private.pem] [--key-out private.pem]
 *   node scripts/evidence-envelopes.mjs --verify
 *
 * An envelope is what the old receipt did not bind. The raw `contentHash` in
 * lib/evidence.ts is sha256 over the snapshot object only — it says nothing
 * about the source URL, the retrieval timestamp, the entity, or which
 * canonicalization produced it. The envelope adds those fields, chains each
 * receipt to the one before it, and signs the result with Ed25519.
 *
 * A valid signature establishes receipt integrity: this snapshot, at this
 * timestamp, for this entity, from this URL, unchanged since signing. It does
 * NOT establish that the underlying source claim is accurate.
 *
 * The verification logic lives in scripts/lib/envelope-check.mjs so the
 * tampering tests run exactly the same checks as this CLI.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { createPrivateKey, createPublicKey, generateKeyPairSync, sign } from "node:crypto";
import {
  ENVELOPE_CANONICALIZATION,
  buildEnvelopes,
  verifyEnvelopeSet
} from "./lib/envelope-check.mjs";

const ROOT = new URL("..", import.meta.url);
const ENVELOPES_PATH = new URL("data/evidence-envelopes.json", ROOT);
const KEY_HISTORY_PATH = new URL("data/proof-key-history.json", ROOT);
const KEY_ID = "bestaiagent-proof-2026-12-r2";
const SCHEMA_VERSION = 1;
// RC1 historical checkpoint; changes require independent maintainer approval.
const TRUSTED_KEY = "MADdfMcRCX89dnG+xkeuSidQGelMzVpjgPMT+n5leYQ=";
const TRUSTED_ROOT = "sha256:36c52893944018acadf004ede89d589dd5f36dd7075af7200cf739c9b9021de0";
const TRUSTED_COUNT = 69;

const TRUSTED = {
  schemaVersion: SCHEMA_VERSION,
  algorithm: "ed25519",
  envelopeCanonicalization: ENVELOPE_CANONICALIZATION,
  keyId: KEY_ID,
  publicKey: TRUSTED_KEY,
  count: TRUSTED_COUNT,
  rootDigest: TRUSTED_ROOT
};

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const valueOf = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? null : args[index + 1] ?? null;
};

/**
 * The pinned key must still be the active identity in the key history, and no
 * revoked entry may share its public key. Rotation and revocation are recorded
 * in data/proof-key-history.json — see docs/KEY-ROTATION.md.
 */
function assertSigningIdentityIsActive() {
  const history = JSON.parse(readFileSync(KEY_HISTORY_PATH, "utf8"));
  const envelopeKeys = history.keys.filter((key) => key.purpose === "evidence-envelope");
  const entry = envelopeKeys.find((key) => key.keyId === KEY_ID);
  if (!entry) throw new Error(`Signing identity ${KEY_ID} is not in data/proof-key-history.json`);
  if (entry.status !== "active") throw new Error(`Signing identity ${KEY_ID} is ${entry.status}, not active`);
  if (entry.publicKey !== TRUSTED_KEY) {
    throw new Error(`Signing identity ${KEY_ID} public key does not match the pinned checkpoint`);
  }
  const otherActive = envelopeKeys.filter((key) => key.status === "active" && key.keyId !== KEY_ID);
  if (otherActive.length) {
    throw new Error(`Another evidence-envelope key is also active: ${otherActive.map((key) => key.keyId).join(", ")}`);
  }
  if (history.keys.some((key) => key.status === "revoked" && key.publicKey === TRUSTED_KEY)) {
    throw new Error("The pinned signing key is marked revoked in data/proof-key-history.json");
  }
}

function publicKeyToBase64(publicKey) {
  return Buffer.from(publicKey.export({ format: "jwk" }).x, "base64url").toString("base64");
}

function writeEnvelopes(envelopes, publicKeyBase64) {
  const payload = {
    schemaVersion: SCHEMA_VERSION,
    algorithm: "ed25519",
    envelopeCanonicalization: ENVELOPE_CANONICALIZATION,
    signingIdentity: { keyId: KEY_ID, publicKey: publicKeyBase64 },
    count: envelopes.length,
    rootDigest: envelopes.at(-1)?.envelopeDigest ?? null,
    envelopes
  };
  writeFileSync(ENVELOPES_PATH, `${JSON.stringify(payload, null, 2)}\n`);
  return payload;
}

if (flag("--report")) {
  const envelopes = buildEnvelopes(KEY_ID);
  const byVersion = {};
  for (const envelope of envelopes) {
    const key = envelope.canonicalization ?? "unresolved";
    byVersion[key] = (byVersion[key] ?? 0) + 1;
  }
  console.log(`envelopes: ${envelopes.length}`);
  console.log(`canonicalization: ${JSON.stringify(byVersion)}`);
  console.log(`unresolved: ${envelopes.filter((envelope) => envelope.snapshotDigest === null).length}`);
  console.log(`root digest: ${envelopes.at(-1)?.envelopeDigest}`);
} else if (flag("--generate")) {
  assertSigningIdentityIsActive();
  const keyPath = valueOf("--key");
  let privateKey;
  let publicKey;

  if (keyPath) {
    privateKey = createPrivateKey(readFileSync(keyPath, "utf8"));
    publicKey = createPublicKey(privateKey);
  } else {
    const pair = generateKeyPairSync("ed25519");
    privateKey = pair.privateKey;
    publicKey = pair.publicKey;
    const keyOut = valueOf("--key-out");
    if (keyOut) {
      writeFileSync(keyOut, privateKey.export({ format: "pem", type: "pkcs8" }), { mode: 0o600, flag: "wx" });
      console.log(`Private key written to ${keyOut} — keep it out of the repository.`);
    } else {
      console.log("No --key or --key-out given; the private key was discarded.");
    }
  }

  if (publicKeyToBase64(publicKey) !== TRUSTED_KEY) throw new Error("Signing key is not authorized for this historical identity");
  const envelopes = buildEnvelopes(KEY_ID).map((envelope) => ({
    ...envelope,
    signature: sign(null, Buffer.from(envelope.envelopeDigest), privateKey).toString("base64")
  }));

  const payload = writeEnvelopes(envelopes, publicKeyToBase64(publicKey));
  console.log(`Signed ${payload.count} envelopes with ${KEY_ID}.`);
  console.log(`root digest: ${payload.rootDigest}`);
} else if (flag("--verify")) {
  assertSigningIdentityIsActive();
  const payload = JSON.parse(readFileSync(ENVELOPES_PATH, "utf8"));
  const expected = buildEnvelopes(KEY_ID);
  const errors = verifyEnvelopeSet({ payload, expected, trusted: TRUSTED });

  if (errors.length) {
    for (const error of errors) console.error(`FAIL ${error}`);
    process.exitCode = 1;
  } else {
    console.log(`envelopes verified: ${payload.envelopes.length}, chain intact, signatures valid, root ${payload.rootDigest}`);
  }
} else {
  console.error("Usage: node scripts/evidence-envelopes.mjs --report | --generate [--key file] | --verify");
  process.exitCode = 2;
}
