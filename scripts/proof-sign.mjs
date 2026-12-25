#!/usr/bin/env node
/**
 * Proof Registry tooling — recompute evidence hashes and sign the registry digest.
 *
 *   node scripts/proof-sign.mjs --report
 *   node scripts/proof-sign.mjs --generate [--key-out /path/to/private.pem]
 *   node scripts/proof-sign.mjs --verify
 *   node scripts/proof-sign.mjs --sign --key /path/to/private.pem
 *
 * The digest here is computed independently of the Next.js build (this script
 * parses lib/evidence.ts and lib/recovery-evidence.ts directly) so that the
 * signature is checked against a second implementation, not against itself.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify } from "node:crypto";

const ROOT = new URL("..", import.meta.url);

function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

function loadEvidence() {
  const repoSnapshot = (id, fullName, defaultBranch, archived, visibility, size) => ({
    id, fullName, defaultBranch, archived, visibility, size
  });

  const extract = (file) => {
    const source = readFileSync(new URL(`lib/${file}`, ROOT), "utf8");
    const start = source.indexOf("= [");
    if (start === -1) throw new Error(`Could not find array literal in lib/${file}`);
    const end = source.lastIndexOf("];");
    if (end === -1) throw new Error(`Could not find array terminator in lib/${file}`);
    const literal = source.slice(start + 2, end + 1);
    return new Function("repoSnapshot", `return ${literal};`)(repoSnapshot);
  };

  return [...extract("evidence.ts"), ...extract("recovery-evidence.ts")];
}

function buildRegistry() {
  const evidence = loadEvidence();
  const records = evidence.map((record) => {
    const recomputedHash = `sha256:${createHash("sha256").update(stableStringify(record.snapshot)).digest("hex")}`;
    return {
      evidenceId: record.id,
      recordedHash: record.contentHash,
      recomputedHash,
      reproduces: recomputedHash === record.contentHash
    };
  });

  const digestInput = records
    .map(({ evidenceId, recordedHash, recomputedHash }) => ({ evidenceId, recordedHash, recomputedHash }))
    .sort((a, b) => a.evidenceId.localeCompare(b.evidenceId));

  const digest = `sha256:${createHash("sha256").update(stableStringify(digestInput)).digest("hex")}`;
  const reproduces = records.filter((record) => record.reproduces).length;

  return { records, digest, summary: { total: records.length, reproduces, doesNotReproduce: records.length - reproduces } };
}

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const valueOf = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? null : args[index + 1] ?? null;
};

const signaturePath = new URL("data/proof-signature.json", ROOT);
const KEY_ID = "bestaiagent-proof-2026-12";

const registry = buildRegistry();

if (flag("--report")) {
  console.log(`Proof Registry: ${registry.summary.total} receipts, ${registry.summary.reproduces} reproduce, ${registry.summary.doesNotReproduce} do not.`);
  console.log(`registry digest: ${registry.digest}`);
  for (const record of registry.records.filter((entry) => !entry.reproduces)) {
    console.log(`  mismatch ${record.evidenceId}`);
  }
  process.exitCode = 0;
} else if (flag("--generate")) {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const jwk = publicKey.export({ format: "jwk" });
  const rawPublic = Buffer.from(jwk.x, "base64url");
  const signature = sign(null, Buffer.from(registry.digest), privateKey).toString("base64");
  const payload = {
    algorithm: "ed25519",
    keyId: KEY_ID,
    publicKey: rawPublic.toString("base64"),
    signature,
    digest: registry.digest,
    signedAt: new Date().toISOString().slice(0, 10)
  };
  writeFileSync(signaturePath, `${JSON.stringify(payload, null, 2)}\n`);

  const keyOut = valueOf("--key-out");
  if (keyOut) {
    writeFileSync(keyOut, privateKey.export({ format: "pem", type: "pkcs8" }));
    console.log(`Private key written to ${keyOut} — keep it out of the repository.`);
  } else {
    console.log("No --key-out given; the private key was discarded. Re-signing will need a new key.");
  }
  console.log(`Signed registry digest ${registry.digest} with key ${KEY_ID}.`);
} else if (flag("--verify")) {
  const payload = JSON.parse(readFileSync(signaturePath, "utf8"));
  const publicKey = createPublicKey({
    key: { kty: "OKP", crv: "Ed25519", x: Buffer.from(payload.publicKey, "base64").toString("base64url") },
    format: "jwk"
  });
  const digestMatches = payload.digest === registry.digest;
  const signatureOk = verify(null, Buffer.from(registry.digest), publicKey, Buffer.from(payload.signature, "base64"));
  console.log(`digest matches current registry: ${digestMatches}`);
  console.log(`signature valid for current digest: ${signatureOk}`);
  process.exitCode = digestMatches && signatureOk ? 0 : 1;
} else if (flag("--sign")) {
  const keyPath = valueOf("--key");
  if (!keyPath) throw new Error("--sign needs --key <private.pem>");
  const privateKey = createPrivateKey(readFileSync(keyPath, "utf8"));
  const publicKey = createPublicKey(privateKey);
  const rawPublic = Buffer.from(publicKey.export({ format: "jwk" }).x, "base64url");
  const payload = {
    algorithm: "ed25519",
    keyId: KEY_ID,
    publicKey: rawPublic.toString("base64"),
    signature: sign(null, Buffer.from(registry.digest), privateKey).toString("base64"),
    digest: registry.digest,
    signedAt: new Date().toISOString().slice(0, 10)
  };
  writeFileSync(signaturePath, `${JSON.stringify(payload, null, 2)}\n`);
  console.log(`Re-signed registry digest ${registry.digest}.`);
} else {
  console.error("Usage: node scripts/proof-sign.mjs --report | --generate [--key-out file] | --verify | --sign --key file");
  process.exitCode = 2;
}
