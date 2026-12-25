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

import { readFileSync, writeFileSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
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
const expectedCatalogDigest = valueOf("--catalog-digest");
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

if (!Number.isInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 30000) die("timeout must be an integer between 100 and 30000 ms");
if (!Number.isInteger(memoryLimitMb) || memoryLimitMb < 32 || memoryLimitMb > 256) die("memory must be an integer between 32 and 256 MB");
for (const [path, limit] of [[workflowPath, 256000], [catalogPath, 16000000]]) {
  const info = statSync(path);
  if (!info.isFile() || info.size > limit) die("input must be a bounded regular file");
}
const catalogBytes = readFileSync(catalogPath);
const catalogDigest = sha256(catalogBytes);
if (expectedCatalogDigest !== null && expectedCatalogDigest !== catalogDigest) die("catalog digest mismatch");
if (keyPath && !expectedCatalogDigest) die("signed execution requires an independently trusted --catalog-digest");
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
const snapshotPath = join(jobDir, "catalog.json");
writeFileSync(snapshotPath, catalogBytes, { mode: 0o600, flag: "wx" });
writeFileSync(jobPath, JSON.stringify({ workflow, catalogPath: snapshotPath }));

// OS-level network isolation: run the executor in a new network namespace with
// only a down loopback interface. Fail-closed: when user namespaces are not
// available the run is refused unless --allow-no-isolation is passed explicitly.
function detectIsolation() {
  if (process.platform !== "linux") return "none";
  const probe = spawnSync("unshare", ["--net", "--map-root-user", "true"], { stdio: "ignore" });
  return probe.status === 0 ? "netns" : "none";
}
const isolation = detectIsolation();
if (isolation === "none" && !args.includes("--allow-no-isolation")) {
  die("OS-level network isolation is unavailable (unshare --net failed); refusing to run without it. Pass --allow-no-isolation to override, and the receipt will record isolation: none.");
}

const nodeArgs = [
  `--max-old-space-size=${memoryLimitMb}`,
  "--experimental-permission",
  `--allow-fs-read=${fileURLToPath(EXECUTOR)}`,
  `--allow-fs-read=${jobPath}`,
  `--allow-fs-read=${snapshotPath}`,
  fileURLToPath(EXECUTOR),
  jobPath
];

// Hard CPU-seconds rlimit (RLIMIT_CPU) around the same chain, when prlimit exists.
const cpuSeconds = Math.max(1, Math.ceil(timeoutMs / 1000));
const hasPrlimit = spawnSync("prlimit", ["--cpu=100", "--", "true"], { stdio: "ignore" }).status === 0;

let chain = [process.execPath, ...nodeArgs];
if (isolation === "netns") chain = ["unshare", "--net", "--map-root-user", ...chain];
if (hasPrlimit) chain = ["prlimit", `--cpu=${cpuSeconds}`, "--", ...chain];
const [command, ...commandArgs] = chain;

const startedAt = new Date().toISOString();
const run = spawnSync(
  command,
  commandArgs,
  { encoding: "utf8", maxBuffer: 512000, timeout: timeoutMs, killSignal: "SIGKILL", env: { PATH: process.env.PATH } }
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
  catalogDigest,
  runner: {
    name: "studio-run",
    version: "1.0.0",
    node: process.version,
    memoryLimitMb,
    timeoutMs,
    maxSteps: 50,
    isolation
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
  if (process.platform !== "win32" && (statSync(keyPath).mode & 0o077)) die("private key must not be accessible to group or others");
  const privateKey = createPrivateKey({ key: readFileSync(keyPath, "utf8"), passphrase: process.env.STUDIO_KEY_PASSPHRASE });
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
writeFileSync(receiptPath, `${JSON.stringify(receipt, null, 2)}\n`, { mode: 0o600, flag: "wx" });

console.log(`studio-run: ${executed.results.length} step(s) resolved, output ${executed.outputDigest}`);
console.log(`receipt: ${receiptPath} (${signingIdentity ? `signed by ${signingIdentity}` : "unsigned"})`);
console.log(`receiptDigest: ${receiptDigest}`);
