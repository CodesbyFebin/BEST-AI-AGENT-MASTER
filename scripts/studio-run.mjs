#!/usr/bin/env node
/**
 * Agent Studio — restricted local execution.
 *
 *   node scripts/studio-run.mjs --workflow data/studio-workflow-sample.json \
 *        [--receipt studio-receipt.json] [--key private.pem] \
 *        [--catalog out/catalog.json] [--timeout 10000] [--memory 128]
 *
 * What this does
 *   Validates a Studio workflow, checks the permissions it asks for, spawns the
 *   executor (scripts/lib/studio-exec.mjs) under a memory cap and a timeout,
 *   resolves every step against the built public catalog, and writes an
 *   execution receipt. With --key the receipt is Ed25519-signed.
 *
 * What this does NOT do
 *   It does not call a model and does not run an agent. The claim a receipt
 *   makes is: every step resolved to a public, evidence-gated catalog record,
 *   under these limits, with these permissions. Nothing more.
 *
 * Permissions
 *   A workflow declares { catalogRead, network, fsWrite }. Only
 *   catalogRead: true, network: false and fsWrite: ["receipt"] are granted.
 *   Anything else is refused before the executor starts.
 */

import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash, createPrivateKey, createPublicKey, sign } from "node:crypto";
import { spawnSync } from "node:child_process";

const ROOT = new URL("..", import.meta.url);
const KEY_HISTORY = new URL("data/proof-key-history.json", ROOT);
const EXECUTOR = new URL("scripts/lib/studio-exec.mjs", ROOT);

const args = process.argv.slice(2);
const valueOf = (name, fallback = null) => {
  const index = args.indexOf(name);
  return index === -1 ? fallback : args[index + 1] ?? fallback;
};

const workflowPath = valueOf("--workflow");
if (!workflowPath) {
  console.error("Usage: node scripts/studio-run.mjs --workflow <file> [--receipt out.json] [--key private.pem]");
  process.exit(2);
}

const receiptPath = valueOf("--receipt", "studio-receipt.json");
const keyPath = valueOf("--key");
const catalogPath = valueOf("--catalog", "out/catalog.json");
const timeoutMs = Number(valueOf("--timeout", "10000"));
const memoryLimitMb = Number(valueOf("--memory", "128"));

const stableStringify = (value) => {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
};
const sha256 = (text) => `sha256:${createHash("sha256").update(text).digest("hex")}`;

function die(message) {
  console.error(`studio-run: ${message}`);
  process.exit(1);
}

let workflow;
try {
  workflow = JSON.parse(readFileSync(workflowPath, "utf8"));
} catch (error) {
  die(`could not read workflow: ${error instanceof Error ? error.message : String(error)}`);
}

if (!workflow || typeof workflow !== "object" || !Array.isArray(workflow.steps)) {
  die("workflow must be an object with a steps array");
}

/* ---------- permissions ---------- */

const ALLOWED_PERMISSIONS = ["catalogRead", "network", "fsWrite"];
const requested = workflow.permissions ?? { catalogRead: true, network: false, fsWrite: ["receipt"] };

for (const key of Object.keys(requested)) {
  if (!ALLOWED_PERMISSIONS.includes(key)) die(`unknown permission "${key}" — refused`);
}
if (requested.catalogRead !== true) die("catalogRead must be true — the runtime has nothing else to read");
if (requested.network !== false) die("network permission is not available to the Studio runtime — refused");
const fsWrite = requested.fsWrite ?? [];
if (!Array.isArray(fsWrite) || fsWrite.some((entry) => entry !== "receipt")) {
  die('fsWrite only allows "receipt" — refused');
}
const permissions = { catalogRead: true, network: false, fsWrite: ["receipt"] };

/* ---------- run the executor under limits ---------- */

const jobDir = mkdtempSync(join(tmpdir(), "studio-run-"));
const jobPath = join(jobDir, "job.json");
writeFileSync(jobPath, JSON.stringify({ workflow, catalogPath }));

const startedAt = new Date().toISOString();
const run = spawnSync(
  process.execPath,
  [`--max-old-space-size=${memoryLimitMb}`, EXECUTOR.pathname, jobPath],
  { encoding: "utf8", timeout: timeoutMs, killSignal: "SIGKILL", env: { PATH: process.env.PATH } }
);
const finishedAt = new Date().toISOString();
rmSync(jobDir, { recursive: true, force: true });

if (run.error) die(`executor failed to start: ${run.error.message}`);
if (run.signal === "SIGKILL" || run.status === null) die(`executor exceeded the ${timeoutMs}ms timeout`);
if (run.status !== 0) {
  let detail = run.stdout || run.stderr || "unknown error";
  try { detail = JSON.parse(run.stdout).error ?? detail; } catch { /* keep raw */ }
  die(detail);
}

let executed;
try {
  executed = JSON.parse(run.stdout);
} catch {
  die(`executor returned unreadable output: ${run.stdout.slice(0, 200)}`);
}
if (!executed?.ok) die(executed?.error ?? "executor reported failure");

/* ---------- receipt ---------- */

const body = {
  schemaVersion: 1,
  workflowId: typeof workflow.id === "string" ? workflow.id : "wf-unnamed",
  workflowName: typeof workflow.name === "string" ? workflow.name : "",
  workflowDigest: sha256(stableStringify(workflow)),
  runner: {
    name: "studio-run",
    version: "1.0.0",
    node: process.version,
    memoryLimitMb,
    timeoutMs,
    maxSteps: 50
  },
  permissions,
  startedAt,
  finishedAt,
  steps: executed.results,
  outputDigest: executed.outputDigest
};

const receiptDigest = sha256(stableStringify(body));
let signingIdentity = null;
let signature = null;

if (keyPath) {
  const privateKey = createPrivateKey(readFileSync(keyPath, "utf8"));
  const publicKey = createPublicKey(privateKey);
  const publicKeyBase64 = Buffer.from(publicKey.export({ format: "jwk" }).x, "base64url").toString("base64");
  const history = JSON.parse(readFileSync(KEY_HISTORY, "utf8"));
  const entry = history.keys.find(
    (key) => key.publicKey === publicKeyBase64 && key.purpose === "execution-receipt" && key.status === "active"
  );
  if (!entry) die("signing key is not an active execution-receipt identity in data/proof-key-history.json");
  signingIdentity = entry.keyId;
  signature = sign(null, Buffer.from(receiptDigest), privateKey).toString("base64");
}

const receipt = { ...body, receiptDigest, signingIdentity, signature };
writeFileSync(receiptPath, `${JSON.stringify(receipt, null, 2)}\n`);

console.log(`studio-run: ${executed.results.length} step(s) resolved, output ${executed.outputDigest}`);
console.log(`receipt: ${receiptPath} (${signingIdentity ? `signed by ${signingIdentity}` : "unsigned"})`);
console.log(`receiptDigest: ${receiptDigest}`);
