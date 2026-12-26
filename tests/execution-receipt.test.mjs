import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { verifyReceipt } from "../scripts/verify-execution-receipt.mjs";

const receipt = JSON.parse(readFileSync(new URL("../data/sample-execution-receipt.json", import.meta.url), "utf8"));
const keyHistory = JSON.parse(readFileSync(new URL("../data/proof-key-history.json", import.meta.url), "utf8"));
const clone = (value) => JSON.parse(JSON.stringify(value));

const verify = (candidate, history = keyHistory) => verifyReceipt(candidate, history);

test("the committed sample receipt verifies", () => {
  assert.deepEqual(verify(receipt), []);
  assert.equal(receipt.signingIdentity, "bestaiagent-studio-2026-12-r3");
  assert.ok(receipt.steps.length > 0);
});

test("the receipt records the isolation mode and the catalog digest", () => {
  assert.ok(["netns", "none"].includes(receipt.runner.isolation), `unexpected isolation ${receipt.runner.isolation}`);
  assert.match(receipt.catalogDigest, /^sha256:[0-9a-f]{64}$/);
});

test("tampering a resolved step is rejected", () => {
  const tampered = clone(receipt);
  tampered.steps[0].name = "Some Other Agent";
  const errors = verify(tampered);
  assert.ok(errors.some((error) => error.includes("outputDigest")));
  assert.ok(errors.some((error) => error.includes("receiptDigest")));
});

test("tampering the catalog digest is rejected", () => {
  const tampered = clone(receipt);
  tampered.catalogDigest = "sha256:" + "0".repeat(64);
  const errors = verify(tampered);
  assert.ok(errors.some((error) => error.includes("receiptDigest")));
});

test("a receipt with no catalog digest is rejected", () => {
  const tampered = clone(receipt);
  delete tampered.catalogDigest;
  assert.ok(verify(tampered).some((error) => error.includes("catalogDigest")));
});

test("studio-run rejects a catalog digest that does not match", () => {
  const dir = mkdtempSync(join(tmpdir(), "studio-test-"));
  try {
    const result = spawnSync(
      process.execPath,
      [
        new URL("../scripts/studio-run.mjs", import.meta.url).pathname,
        "--workflow", new URL("../data/studio-workflow-sample.json", import.meta.url).pathname,
        "--catalog", new URL("./fixtures/studio-catalog.json", import.meta.url).pathname,
        "--catalog-digest", "sha256:" + "0".repeat(64),
        "--receipt", join(dir, "r.json")
      ],
      { encoding: "utf8", cwd: new URL("..", import.meta.url).pathname }
    );
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /catalog digest mismatch/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("studio-run refuses a signed receipt without a catalog digest", () => {
  const dir = mkdtempSync(join(tmpdir(), "studio-test-"));
  try {
    const result = spawnSync(
      process.execPath,
      [
        new URL("../scripts/studio-run.mjs", import.meta.url).pathname,
        "--workflow", new URL("../data/studio-workflow-sample.json", import.meta.url).pathname,
        "--catalog", new URL("./fixtures/studio-catalog.json", import.meta.url).pathname,
        "--key", join(dir, "no-such-key.pem"),
        "--receipt", join(dir, "r.json")
      ],
      { encoding: "utf8", cwd: new URL("..", import.meta.url).pathname }
    );
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /signed execution requires an independently trusted --catalog-digest/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("tampering the permissions block is rejected", () => {
  const tampered = clone(receipt);
  tampered.permissions.network = true;
  assert.ok(verify(tampered).some((error) => error.includes("receiptDigest")));
});

test("tampering the runner limits is rejected", () => {
  const tampered = clone(receipt);
  tampered.runner.memoryLimitMb = 4096;
  assert.ok(verify(tampered).some((error) => error.includes("receiptDigest")));
});

test("tampering the signature is rejected", () => {
  const tampered = clone(receipt);
  const bytes = Buffer.from(tampered.signature, "base64");
  bytes[0] ^= 0xff;
  tampered.signature = bytes.toString("base64");
  assert.ok(verify(tampered).some((error) => error.includes("signature is invalid")));
});

test("an unknown signing identity is rejected", () => {
  const tampered = clone(receipt);
  tampered.signingIdentity = "someone-else";
  assert.ok(verify(tampered).some((error) => error.includes("not a registered execution-receipt key")));
});

test("an unsigned receipt is rejected", () => {
  const tampered = clone(receipt);
  tampered.signature = null;
  tampered.signingIdentity = null;
  assert.ok(verify(tampered).some((error) => error.includes("unsigned")));
});

test("a revoked execution-receipt key is rejected", () => {
  const history = clone(keyHistory);
  const entry = history.keys.find((key) => key.keyId === receipt.signingIdentity);
  entry.status = "revoked";
  assert.ok(verify(receipt, history).some((error) => error.includes("revoked")));
});

test("a key registered for a different purpose is rejected", () => {
  const history = clone(keyHistory);
  const entry = history.keys.find((key) => key.keyId === receipt.signingIdentity);
  entry.purpose = "evidence-envelope";
  assert.ok(verify(receipt, history).some((error) => error.includes("not a registered execution-receipt key")));
});

test("studio-run fails closed when OS-level isolation is unavailable", () => {
  const dir = mkdtempSync(join(tmpdir(), "studio-test-"));
  try {
    const result = spawnSync(
      process.execPath,
      [
        new URL("../scripts/studio-run.mjs", import.meta.url).pathname,
        "--workflow", new URL("../data/studio-workflow-sample.json", import.meta.url).pathname,
        "--catalog", new URL("./fixtures/studio-catalog.json", import.meta.url).pathname,
        "--receipt", join(dir, "r.json")
      ],
      { encoding: "utf8", cwd: new URL("..", import.meta.url).pathname, env: { PATH: "/nonexistent" } }
    );
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /OS-level network isolation is unavailable/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("studio-run refuses a workflow that asks for network permission", () => {
  const dir = mkdtempSync(join(tmpdir(), "studio-test-"));
  const workflow = JSON.parse(readFileSync(new URL("../data/studio-workflow-sample.json", import.meta.url), "utf8"));
  workflow.permissions = { catalogRead: true, network: true, fsWrite: ["receipt"] };
  const path = join(dir, "workflow.json");
  writeFileSync(path, JSON.stringify(workflow));
  try {
    const result = spawnSync(
      process.execPath,
      [new URL("../scripts/studio-run.mjs", import.meta.url).pathname, "--workflow", path, "--allow-no-isolation", "--catalog", new URL("./fixtures/studio-catalog.json", import.meta.url).pathname, "--receipt", join(dir, "r.json")],
      { encoding: "utf8", cwd: new URL("..", import.meta.url).pathname }
    );
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /network permission is not available/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("studio-run refuses a step that is not in the public catalog", () => {
  const dir = mkdtempSync(join(tmpdir(), "studio-test-"));
  const workflow = JSON.parse(readFileSync(new URL("../data/studio-workflow-sample.json", import.meta.url), "utf8"));
  workflow.steps = [{ id: "step-1", kind: "agent", ref: "not-a-real-entity" }];
  const path = join(dir, "workflow.json");
  writeFileSync(path, JSON.stringify(workflow));
  try {
    const result = spawnSync(
      process.execPath,
      [new URL("../scripts/studio-run.mjs", import.meta.url).pathname, "--workflow", path, "--allow-no-isolation", "--catalog", new URL("./fixtures/studio-catalog.json", import.meta.url).pathname, "--receipt", join(dir, "r.json")],
      { encoding: "utf8", cwd: new URL("..", import.meta.url).pathname }
    );
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /not a public verified record/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
