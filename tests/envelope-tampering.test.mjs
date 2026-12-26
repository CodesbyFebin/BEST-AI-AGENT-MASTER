import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import { buildEnvelopes, verifyEnvelopeSet } from "../scripts/lib/envelope-check.mjs";

const manifest = JSON.parse(readFileSync(new URL("../data/evidence-envelopes.json", import.meta.url), "utf8"));
const history = JSON.parse(readFileSync(new URL("../data/proof-key-history.json", import.meta.url), "utf8"));
const script = readFileSync(new URL("../scripts/evidence-envelopes.mjs", import.meta.url), "utf8");

const constant = (name) => script.match(new RegExp(`const ${name} = "([^"]+)"`))?.[1];
const TRUSTED = {
  schemaVersion: Number(script.match(/const SCHEMA_VERSION = (\d+)/)?.[1]),
  algorithm: "ed25519",
  envelopeCanonicalization: "js-sorted-compact-v1",
  keyId: constant("KEY_ID"),
  publicKey: constant("TRUSTED_KEY"),
  count: Number(script.match(/const TRUSTED_COUNT = (\d+)/)?.[1]),
  rootDigest: constant("TRUSTED_ROOT")
};

const clone = (value) => JSON.parse(JSON.stringify(value));

const verify = (payload, expected = buildEnvelopes(TRUSTED.keyId), trusted = TRUSTED) =>
  verifyEnvelopeSet({ payload, expected, trusted });

test("the committed manifest verifies with no errors", () => {
  assert.deepEqual(verify(manifest), []);
});

test("tampering a source URL is rejected", () => {
  const tampered = clone(manifest);
  tampered.envelopes[5].sourceUrl = "https://example.org/fake";
  const errors = verify(tampered);
  assert.ok(errors.length > 0);
  assert.ok(errors.some((error) => error.includes("source receipt mismatch")));
});

test("tampering a snapshot digest is rejected", () => {
  const tampered = clone(manifest);
  tampered.envelopes[0].snapshotDigest = "sha256:" + "0".repeat(64);
  const errors = verify(tampered);
  assert.ok(errors.some((error) => error.includes("snapshot digest")) || errors.some((error) => error.includes("digest mismatch")));
});

test("tampering a signature is rejected", () => {
  const tampered = clone(manifest);
  const signature = Buffer.from(tampered.envelopes[10].signature, "base64");
  signature[0] ^= 0xff;
  tampered.envelopes[10].signature = signature.toString("base64");
  assert.ok(verify(tampered).some((error) => error.includes("signature invalid")));
});

test("truncating the chain is rejected", () => {
  const tampered = clone(manifest);
  tampered.envelopes = tampered.envelopes.slice(0, 68);
  tampered.count = 68;
  const errors = verify(tampered);
  assert.ok(errors.length > 0);
  assert.ok(errors.some((error) => error.includes("checkpoint mismatch")));
});

test("truncating the chain without updating the count is rejected", () => {
  const tampered = clone(manifest);
  tampered.envelopes = tampered.envelopes.slice(0, 68);
  assert.ok(verify(tampered).some((error) => error.includes("checkpoint mismatch")));
});

test("swapping the signing public key is rejected", () => {
  const tampered = clone(manifest);
  tampered.signingIdentity.publicKey = "A".repeat(43) + "=";
  const errors = verify(tampered);
  assert.ok(errors.some((error) => error.includes("checkpoint mismatch")));
});

test("changing the root digest is rejected", () => {
  const tampered = clone(manifest);
  tampered.rootDigest = "sha256:" + "f".repeat(64);
  assert.ok(verify(tampered).some((error) => error.includes("checkpoint mismatch")));
});

test("re-signing a tampered envelope with an attacker key is rejected", () => {
  const attacker = generateKeyPairSync("ed25519");
  const tampered = clone(manifest);
  tampered.envelopes[3].sourceUrl = "https://example.org/attacker";
  tampered.envelopes[3].signature = sign(
    null,
    Buffer.from(tampered.envelopes[3].envelopeDigest),
    attacker.privateKey
  ).toString("base64");
  const errors = verify(tampered);
  assert.ok(errors.length > 0);
});

test("an envelope digest is reproducible with an independent serializer", () => {
  const sort = (value) => {
    if (Array.isArray(value)) return value.map(sort);
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sort(value[key])]));
    }
    return value;
  };
  const envelope = manifest.envelopes[0];
  const payload = sort({
    receiptId: envelope.receiptId,
    entityId: envelope.entityId,
    sourceUrl: envelope.sourceUrl,
    retrievedAt: envelope.retrievedAt,
    canonicalization: envelope.canonicalization,
    snapshotDigest: envelope.snapshotDigest,
    recordedHash: envelope.recordedHash,
    previousEnvelopeDigest: envelope.previousEnvelopeDigest,
    signingIdentity: envelope.signingIdentity
  });
  const recomputed = "sha256:" + createHash("sha256").update(JSON.stringify(payload)).digest("hex");
  assert.equal(recomputed, envelope.envelopeDigest);
});

test("the key history has exactly one active evidence-envelope identity, and it is the pinned key", () => {
  const envelopeKeys = history.keys.filter((key) => key.purpose === "evidence-envelope");
  const active = envelopeKeys.filter((key) => key.status === "active");
  assert.equal(active.length, 1);
  assert.equal(active[0].publicKey, TRUSTED.publicKey);
  assert.equal(active[0].keyId, TRUSTED.keyId);
  assert.equal(history.keys.some((key) => key.status === "revoked" && key.publicKey === TRUSTED.publicKey), false);
  assert.equal(envelopeKeys.filter((key) => key.status === "retired").length >= 1, true);
});

test("each key purpose has at most one active identity", () => {
  const byPurpose = new Map();
  for (const key of history.keys) {
    if (key.status !== "active") continue;
    byPurpose.set(key.purpose, (byPurpose.get(key.purpose) ?? 0) + 1);
  }
  for (const [purpose, count] of byPurpose) {
    assert.equal(count, 1, `purpose ${purpose} has ${count} active keys`);
  }
  for (const key of history.keys) assert.ok(key.purpose, `${key.keyId} has no purpose`);
});
