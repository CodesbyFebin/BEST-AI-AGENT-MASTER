#!/usr/bin/env node
/**
 * Backup and restore verification for the evidence and signing artefacts.
 *
 *   node scripts/backup-evidence.mjs --create <dir>
 *   node scripts/backup-evidence.mjs --verify <dir>
 *
 * Copies the artefacts a restore would need — evidence envelopes, the registry
 * signature, the public key history, the signed sample receipt, the benchmark
 * results and the workflow sample — into a directory with a SHA-256 manifest.
 * `--verify` recomputes every digest and reports a mismatch instead of
 * silently accepting a damaged backup.
 *
 * The manifest is itself a file: its digest is printed so it can be recorded
 * separately. This does not back up private keys — those are operator-managed
 * and never belong in the repository or a repository backup.
 */

import { copyFileSync, mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url);
const ARTEFACTS = [
  "data/evidence-envelopes.json",
  "data/proof-signature.json",
  "data/proof-key-history.json",
  "data/sample-execution-receipt.json",
  "data/studio-workflow-sample.json",
  "data/benchmark-results/route-payloads.json",
  "data/security-review-register.json"
];

const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const args = process.argv.slice(2);
const mode = args[0];
const dir = args[1];

if (!dir || (mode !== "--create" && mode !== "--verify")) {
  console.error("Usage: node scripts/backup-evidence.mjs --create|--verify <dir>");
  process.exit(2);
}

if (mode === "--create") {
  mkdirSync(dir, { recursive: true });
  const entries = [];
  for (const rel of ARTEFACTS) {
    const source = new URL(rel, ROOT);
    if (!existsSync(source)) throw new Error(`missing artefact: ${rel}`);
    const buffer = readFileSync(source);
    copyFileSync(source, join(dir, rel.replaceAll("/", "__")));
    entries.push({ file: rel, sha256: sha256(buffer), bytes: buffer.length });
  }
  const manifest = { schemaVersion: 1, artefacts: entries };
  const manifestBytes = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`);
  writeFileSync(join(dir, "MANIFEST.json"), manifestBytes);
  console.log(`backup written: ${entries.length} artefacts -> ${dir}`);
  console.log(`manifest sha256: ${sha256(manifestBytes)}`);
} else {
  const manifest = JSON.parse(readFileSync(join(dir, "MANIFEST.json"), "utf8"));
  const errors = [];
  for (const entry of manifest.artefacts) {
    const file = join(dir, entry.file.replaceAll("/", "__"));
    if (!existsSync(file)) { errors.push(`missing: ${entry.file}`); continue; }
    const actual = sha256(readFileSync(file));
    if (actual !== entry.sha256) errors.push(`digest mismatch: ${entry.file}`);
  }
  if (errors.length) {
    for (const error of errors) console.error(`FAIL ${error}`);
    process.exitCode = 1;
  } else {
    console.log(`backup verified: ${manifest.artefacts.length} artefacts match the manifest`);
  }
}
