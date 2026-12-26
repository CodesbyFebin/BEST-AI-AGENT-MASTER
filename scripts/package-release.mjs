#!/usr/bin/env node
/**
 * Reproducible release packaging.
 *
 *   node scripts/package-release.mjs [out] [release-dir]
 *
 * Produces a byte-identical tarball from the same exported site:
 *   - entries sorted by name
 *   - fixed mtime (epoch), owner/group 0, numeric owner
 *   - gzip without a timestamp (-n)
 * and writes SHA256SUMS next to it.
 *
 * Run it twice on the same build and the digest is the same — that is the
 * reproducibility property. The digest is what gets attested in CI.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const outDir = process.argv[2] ?? "out";
const releaseDir = process.argv[3] ?? "release";

if (!existsSync(outDir)) throw new Error(`missing export directory: ${outDir}`);
mkdirSync(releaseDir, { recursive: true });

const sha = spawnSync("git", ["rev-parse", "--short=12", "HEAD"], { encoding: "utf8" }).stdout.trim() || "nogit";
const tarballName = `bestaiagent-${sha}.tar.gz`;
const tarballPath = join(releaseDir, tarballName);

const tar = spawnSync(
  "bash",
  ["-c", `set -o pipefail; tar --sort=name --mtime='UTC 1970-01-01' --owner=0 --group=0 --numeric-owner -cf - -C '${outDir}' . | gzip -n > '${tarballPath}'`],
  { encoding: "utf8" }
);
if (tar.status !== 0) throw new Error(`tar failed: ${tar.stderr}`);

const digest = createHash("sha256").update(readFileSync(tarballPath)).digest("hex");
writeFileSync(join(releaseDir, "SHA256SUMS"), `${digest}  ${tarballName}\n`);

console.log(`tarball: ${tarballPath}`);
console.log(`sha256: ${digest}`);
console.log(`checksums: ${join(releaseDir, "SHA256SUMS")}`);
