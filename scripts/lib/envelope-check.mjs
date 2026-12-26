/**
 * Envelope verification logic, extracted so the CLI and the tampering tests
 * run exactly the same checks.
 *
 * The script (scripts/evidence-envelopes.mjs) owns the pinned checkpoint
 * constants. This module never reads them from the manifest it is checking —
 * the caller passes the trusted values in.
 */

import { createPublicKey, verify } from "node:crypto";
import {
  detectCanonicalization,
  loadEvidence,
  serializeCanonical,
  sha256,
  stableStringify
} from "./evidence-source.mjs";

export const ENVELOPE_CANONICALIZATION = "js-sorted-compact-v1";

/** The fields the envelope digest covers — everything except the digest and signature. */
export function envelopePayload(envelope) {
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

/** Rebuilds the expected envelopes from the source receipts in lib/*.ts. */
export function buildEnvelopes(signingKeyId) {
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
      signingIdentity: signingKeyId
    };
    envelope.envelopeDigest = sha256(stableStringify(envelopePayload(envelope)));
    envelopes.push(envelope);
    previousEnvelopeDigest = envelope.envelopeDigest;
  }

  return envelopes;
}

export function publicKeyFromBase64(publicKeyBase64) {
  return createPublicKey({
    key: {
      kty: "OKP",
      crv: "Ed25519",
      x: Buffer.from(publicKeyBase64, "base64").toString("base64url")
    },
    format: "jwk"
  });
}

/** Returns the name of the first checkpoint field that does not match, or null. */
export function checkCheckpoint(payload, trusted) {
  if (payload?.schemaVersion !== trusted.schemaVersion) return "schemaVersion";
  if (payload?.algorithm !== trusted.algorithm) return "algorithm";
  if (payload?.envelopeCanonicalization !== trusted.envelopeCanonicalization) return "envelopeCanonicalization";
  if (payload?.signingIdentity?.keyId !== trusted.keyId) return "signingIdentity.keyId";
  if (payload?.signingIdentity?.publicKey !== trusted.publicKey) return "signingIdentity.publicKey";
  if (payload?.count !== trusted.count) return "count";
  if (payload?.envelopes?.length !== trusted.count) return "envelopes.length";
  if (payload?.rootDigest !== trusted.rootDigest) return "rootDigest";
  return null;
}

/**
 * Verifies a manifest against the trusted checkpoint and the source receipts.
 * Returns an array of human-readable errors; empty means the set is intact.
 */
export function verifyEnvelopeSet({ payload, expected, trusted }) {
  const mismatch = checkCheckpoint(payload, trusted);
  if (mismatch) return [`Historical checkpoint mismatch: ${mismatch}`];
  if (expected.length !== trusted.count) return ["Source receipt count mismatch"];

  const errors = [];
  const publicKey = publicKeyFromBase64(trusted.publicKey);
  let previous = null;

  for (const [index, envelope] of payload.envelopes.entries()) {
    if (stableStringify(envelopePayload(envelope)) !== stableStringify(envelopePayload(expected[index]))) {
      errors.push(`${envelope.receiptId}: source receipt mismatch`);
    }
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
  return errors;
}
