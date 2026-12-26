import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, symlinkSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { loadSigningKey, publicKeyValue } from "../scripts/lib/studio-keys.mjs";
import { runIsolated } from "../scripts/lib/studio-isolation.mjs";

test("encrypted signing key persists across processes and refuses overwrite or wrong passphrase", () => {
  const dir = mkdtempSync(join(tmpdir(), "studio-key-"));
  try {
    const filename = join(dir, "key.pem");
    const passphrase = "test-only-passphrase-not-a-production-secret";
    const args = ["scripts/provision-studio-key.mjs", "bestaiagent-studio-test-key", filename];
    const opts = { encoding: "utf8", env: { ...process.env, STUDIO_KEY_PASSPHRASE: passphrase } };
    const created = spawnSync(process.execPath, args, opts);
    assert.equal(created.status, 0, created.stderr);
    assert.equal(statSync(filename).mode & 0o777, 0o600);
    assert.equal(publicKeyValue(loadSigningKey(filename, passphrase, true)), JSON.parse(created.stdout).publicKey);
    assert.throws(() => loadSigningKey(filename, "wrong-password".repeat(3), true));
    assert.notEqual(spawnSync(process.execPath, args, opts).status, 0);
    symlinkSync(filename, join(dir, "link.pem"));
    assert.throws(() => loadSigningKey(join(dir, "link.pem"), passphrase, true));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("production refuses unsigned or unattested catalog workflow without writing receipt", () => {
  const dir = mkdtempSync(join(tmpdir(), "studio-prod-"));
  try {
    const result = spawnSync(process.execPath, ["scripts/studio-run.mjs", "--production", "--workflow", "data/studio-workflow-sample.json", "--catalog", "tests/fixtures/studio-catalog.json", "--receipt", join(dir, "receipt.json")], { encoding: "utf8" });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /production requires signing key and trusted STUDIO_CATALOG_COMMIT/);
    assert.throws(() => statSync(join(dir, "receipt.json")));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("production sandbox refuses an unpinned runtime image", () => {
  assert.throws(() => runIsolated({ image: "node:22" }), /trusted local image ID/);
});

test("rotation retains the prior public identity and proposes exactly one new active key", () => {
  const dir = mkdtempSync(join(tmpdir(), "studio-rotate-"));
  try {
    const result = spawnSync(process.execPath, ["scripts/rotate-studio-key.mjs", "bestaiagent-studio-rotation-test", join(dir, "key.pem")], {
      encoding: "utf8", env: { ...process.env, STUDIO_KEY_PASSPHRASE: "test-only-rotation-passphrase-123" }
    });
    assert.equal(result.status, 0, result.stderr);
    const candidate = JSON.parse(result.stdout);
    assert.equal(candidate.keys.filter(k => k.purpose === "execution-receipt" && k.status === "active").length, 1);
    const prior = candidate.keys.find(k => k.keyId === "bestaiagent-studio-2026-12-r3");
    assert.equal(prior.status, "retired");
    assert.equal(prior.supersededBy, "bestaiagent-studio-rotation-test");
    assert.equal(candidate.keys.filter(k => k.purpose === "evidence-envelope").length, 2);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
