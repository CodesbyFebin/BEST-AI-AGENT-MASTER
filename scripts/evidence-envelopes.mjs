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
 */

import { readFileSync, writeFileSync } from "node:fs";
import { createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify } from "node:crypto";
import {
  detectCanonicalization,
  loadEvidence,
  serializeCanonical,
  sha256,
  stableStringify
} from "./lib/evidence-source.mjs";

const ROOT = new URL("..", import.meta.url);
const ENVELOPES_PATH = new URL("data/evidence-envelopes.json", ROOT);
const KEY_ID = "bestaiagent-proof-2026-12-r2";
const SCHEMA_VERSION = 1;
// RC1 historical checkpoint; changes require independent maintainer approval.
const TRUSTED_KEY = "MADdfMcRCX89dnG+xkeuSidQGelMzVpjgPMT+n5leYQ=";
const TRUSTED_ROOT = "sha256:36c52893944018acadf004ede89d589dd5f36dd7075af7200cf739c9b9021de0";
const TRUSTED_COUNT = 69;

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const valueOf = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? null : args[index + 1] ?? null;
};

/** The fields the envelope digest covers — everything except the digest and signature. */
function envelopePayload(envelope) {
  return {
    receiptId: envelope.receiptId,
    entityId: envelope.entityId,
    sourceUrl: envelope.sourceUrl,
    retrievedAt: envelope.retrievedAt,
    canonicalization: envelope.canonicalization,
    snapshotDigest: envelope.snapshotDigest,
    recordedHash: envelope.recordedHash,
    previousEnvelopeDigest: envelope.previousEnvelopeDigest,
    signingIdentity: envelope.signingIdentity
  };
}

function buildEnvelopes() {
  const evidence = loadEvidence();
  const envelopes = [];
  let previousEnvelopeDigest = null;

  for (const record of evidence) {
    const canonicalization = detectCanonicalization(record.snapshot, record.contentHash);
    const snapshotDigest = canonicalization
      ? sha256(serializeCanonical(canonicalization, record.snapshot))
      : null;

    const envelope = {
      receiptId: record.id,
      entityId: record.entityId,
      sourceUrl: record.sourceUrl,
      retrievedAt: record.retrievedAt,
      canonicalization,
      snapshotDigest,
      recordedHash: record.contentHash,
      previousEnvelopeDigest,
      signingIdentity: KEY_ID
    };
    envelope.envelopeDigest = sha256(stableStringify(envelopePayload(envelope)));
    envelopes.push(envelope);
    previousEnvelopeDigest = envelope.envelopeDigest;
  }

  return envelopes;
}

function publicKeyToBase64(publicKey) {
  return Buffer.from(publicKey.export({ format: "jwk" }).x, "base64url").toString("base64");
}

function publicKeyFromBase64(publicKeyBase64) {
  return createPublicKey({
    key: {
      kty: "OKP",
      crv: "Ed25519",
      x: Buffer.from(publicKeyBase64, "base64").toString("base64url")
    },
    format: "jwk"
  });
}

function writeEnvelopes(envelopes, publicKeyBase64) {
  const payload = {
    schemaVersion: SCHEMA_VERSION,
    algorithm: "ed25519",
    envelopeCanonicalization: "js-sorted-compact-v1",
    signingIdentity: { keyId: KEY_ID, publicKey: publicKeyBase64 },
    count: envelopes.length,
    rootDigest: envelopes.at(-1)?.envelopeDigest ?? null,
    envelopes
  };
  writeFileSync(ENVELOPES_PATH, `${JSON.stringify(payload, null, 2)}\n`);
  return payload;
}

if (flag("--report")) {
  const envelopes = buildEnvelopes();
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
  const envelopes = buildEnvelopes().map((envelope) => ({
    ...envelope,
    signature: sign(null, Buffer.from(envelope.envelopeDigest), privateKey).toString("base64")
  }));

  const payload = writeEnvelopes(envelopes, publicKeyToBase64(publicKey));
  console.log(`Signed ${payload.count} envelopes with ${KEY_ID}.`);
  console.log(`root digest: ${payload.rootDigest}`);
} else if (flag("--verify")) {
  const payload = JSON.parse(readFileSync(ENVELOPES_PATH, "utf8"));
  const errors = [];
  if (payload.schemaVersion !== SCHEMA_VERSION || payload.algorithm !== "ed25519" || payload.envelopeCanonicalization !== "js-sorted-compact-v1" || payload.signingIdentity?.keyId !== KEY_ID || payload.signingIdentity?.publicKey !== TRUSTED_KEY || payload.count !== TRUSTED_COUNT || payload.envelopes?.length !== TRUSTED_COUNT || payload.rootDigest !== TRUSTED_ROOT) throw new Error("Historical checkpoint mismatch");
  const expected = buildEnvelopes();
  if (expected.length !== TRUSTED_COUNT) throw new Error("Source receipt count mismatch");
  const publicKey = publicKeyFromBase64(TRUSTED_KEY);
  let previous = null;

  for (const [index, envelope] of payload.envelopes.entries()) {
    if (stableStringify(envelopePayload(envelope)) !== stableStringify(envelopePayload(expected[index]))) errors.push(`${envelope.receiptId}: source receipt mismatch`);
    const expectedDigest = sha256(stableStringify(envelopePayload(envelope)));
    if (expectedDigest !== envelope.envelopeDigest) {
      errors.push(`${envelope.receiptId}: envelope digest mismatch`);
    }
    if (envelope.previousEnvelopeDigest !== previous) {
      errors.push(`${envelope.receiptId}: chain broken`);
    }
    const ok = verify(null, Buffer.from(envelope.envelopeDigest), publicKey, Buffer.from(envelope.signature, "base64"));
    if (!ok) errors.push(`${envelope.receiptId}: signature invalid`);
    if (envelope.snapshotDigest !== envelope.recordedHash) {
      errors.push(`${envelope.receiptId}: snapshot digest does not match the recorded hash`);
    }
    previous = envelope.envelopeDigest;
  }

  if (payload.rootDigest !== previous) errors.push("rootDigest does not match the last envelope");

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
