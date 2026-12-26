import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn, spawnSync } from "node:child_process";

const ROOT = new URL("..", import.meta.url).pathname;
const RUNNER = join(ROOT, "scripts/studio-run.mjs");
const CATALOG = join(ROOT, "tests/fixtures/studio-catalog.json");
const SAMPLE = JSON.parse(readFileSync(join(ROOT, "data/studio-workflow-sample.json"), "utf8"));

function writeWorkflow(dir, workflow, name = "workflow.json") {
  const path = join(dir, name);
  writeFileSync(path, JSON.stringify(workflow));
  return path;
}

function run(dir, workflowPath, extra = []) {
  return spawnSync(
    process.execPath,
    [RUNNER, "--workflow", workflowPath, "--allow-no-isolation", "--catalog", CATALOG, "--receipt", join(dir, "receipt.json"), ...extra],
    { encoding: "utf8", cwd: ROOT }
  );
}

test("a workflow above the 50-step cap is refused", () => {
  const dir = mkdtempSync(join(tmpdir(), "studio-robust-"));
  try {
    const steps = Array.from({ length: 51 }, (_, index) => ({ id: `s${index}`, kind: "agent", ref: "openhands" }));
    const path = writeWorkflow(dir, { ...SAMPLE, steps });
    const result = run(dir, path);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /more than 50 steps/);
    assert.equal(existsSync(join(dir, "receipt.json")), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("an oversized workflow file is refused before parsing", () => {
  const dir = mkdtempSync(join(tmpdir(), "studio-robust-"));
  try {
    const path = join(dir, "big.json");
    writeFileSync(path, JSON.stringify({ ...SAMPLE, goal: "x".repeat(300000) }));
    assert.ok(statSync(path).size > 256000);
    const result = run(dir, path);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /input must be a bounded regular file/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("timeout and memory flags are bounded", () => {
  const dir = mkdtempSync(join(tmpdir(), "studio-robust-"));
  try {
    const path = writeWorkflow(dir, SAMPLE);
    const tooShort = run(dir, path, ["--timeout", "50"]);
    assert.notEqual(tooShort.status, 0);
    assert.match(tooShort.stderr, /timeout must be an integer between 100 and 30000 ms/);

    const tooSmall = run(dir, path, ["--memory", "16"]);
    assert.notEqual(tooSmall.status, 0);
    assert.match(tooSmall.stderr, /memory must be an integer between 32 and 256 MB/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a failed run leaves no receipt behind", () => {
  const dir = mkdtempSync(join(tmpdir(), "studio-robust-"));
  try {
    const path = writeWorkflow(dir, { ...SAMPLE, steps: [{ id: "s1", kind: "agent", ref: "not-a-real-entity" }] });
    const result = run(dir, path);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /not a public verified record/);
    assert.equal(existsSync(join(dir, "receipt.json")), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("four concurrent runs each produce their own receipt", async () => {
  const dir = mkdtempSync(join(tmpdir(), "studio-concurrent-"));
  try {
    const path = writeWorkflow(dir, SAMPLE);
    const runs = [0, 1, 2, 3].map(
      (index) =>
        new Promise((resolve) => {
          const child = spawn(
            process.execPath,
            [RUNNER, "--workflow", path, "--allow-no-isolation", "--catalog", CATALOG, "--receipt", join(dir, `receipt-${index}.json`)],
            { cwd: ROOT }
          );
          child.on("exit", (code) => resolve({ index, code }));
        })
    );
    const results = await Promise.all(runs);
    for (const result of results) {
      assert.equal(result.code, 0, `run ${result.index} failed`);
      assert.ok(existsSync(join(dir, `receipt-${result.index}.json`)));
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("backup create and verify round-trip, and tampering is detected", () => {
  const dir = mkdtempSync(join(tmpdir(), "evidence-backup-"));
  try {
    const created = spawnSync(process.execPath, [join(ROOT, "scripts/backup-evidence.mjs"), "--create", dir], { encoding: "utf8" });
    assert.equal(created.status, 0, created.stderr);
    assert.match(created.stdout, /backup written: 7 artefacts/);

    const verified = spawnSync(process.execPath, [join(ROOT, "scripts/backup-evidence.mjs"), "--verify", dir], { encoding: "utf8" });
    assert.equal(verified.status, 0, verified.stderr);
    assert.match(verified.stdout, /backup verified/);

    writeFileSync(join(dir, "data__evidence-envelopes.json"), "tampered");
    const broken = spawnSync(process.execPath, [join(ROOT, "scripts/backup-evidence.mjs"), "--verify", dir], { encoding: "utf8" });
    assert.notEqual(broken.status, 0);
    assert.match(broken.stderr, /digest mismatch: data\/evidence-envelopes\.json/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
