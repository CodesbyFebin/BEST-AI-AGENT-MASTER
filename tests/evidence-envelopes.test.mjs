import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const envelopeFile = JSON.parse(readFileSync(new URL("../data/evidence-envelopes.json", import.meta.url), "utf8"));
const signature = JSON.parse(readFileSync(new URL("../data/proof-signature.json", import.meta.url), "utf8"));

const KNOWN_CANONICALIZATIONS = ["js-sorted-compact-v1", "python-sorted-spaced-v1"];

test("the envelope set is complete and the hash chain is intact", () => {
  assert.equal(envelopeFile.count, envelopeFile.envelopes.length);
  assert.ok(envelopeFile.envelopes.length > 0);
  let previous = null;
  for (const envelope of envelopeFile.envelopes) {
    assert.equal(envelope.previousEnvelopeDigest, previous, `chain broken at ${envelope.receiptId}`);
    assert.match(envelope.envelopeDigest, /^sha256:[0-9a-f]{64}$/);
    previous = envelope.envelopeDigest;
  }
  assert.equal(envelopeFile.rootDigest, previous);
});

test("every envelope names a known canonicalization and binds the recorded hash", () => {
  for (const envelope of envelopeFile.envelopes) {
    assert.ok(
      KNOWN_CANONICALIZATIONS.includes(envelope.canonicalization),
      `${envelope.receiptId}: unknown canonicalization ${envelope.canonicalization}`
    );
    assert.equal(envelope.snapshotDigest, envelope.recordedHash, `${envelope.receiptId}: digest mismatch`);
    assert.match(envelope.sourceUrl, /^https:\/\//);
    assert.ok(envelope.retrievedAt);
    assert.ok(envelope.entityId);
    assert.ok(envelope.signature.length > 0);
  }
});

test("both canonicalization versions are represented and none is unresolved", () => {
  const counts = {};
  for (const envelope of envelopeFile.envelopes) {
    counts[envelope.canonicalization] = (counts[envelope.canonicalization] ?? 0) + 1;
  }
  assert.equal(counts["js-sorted-compact-v1"], 19);
  assert.equal(counts["python-sorted-spaced-v1"], 50);
});

test("envelope signing identity matches the registry signature key", () => {
  assert.equal(envelopeFile.signingIdentity.keyId, signature.keyId);
  assert.equal(envelopeFile.signingIdentity.publicKey, signature.publicKey);
  assert.equal(signature.algorithm, "ed25519");
  assert.equal(envelopeFile.algorithm, "ed25519");
});
