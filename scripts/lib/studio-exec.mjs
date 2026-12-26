#!/usr/bin/env node
/**
 * Restricted Studio executor — the child process that actually runs a workflow.
 *
 * It is spawned by scripts/studio-run.mjs with a memory cap and a timeout, and
 * it does exactly one thing: resolve each workflow step against the built
 * public catalog (out/catalog.json) and return the resolved records.
 *
 * What it is not: it does not call a model, it does not run an agent, and it
 * does not claim a step executed against a real system. The honest claim is
 * "every step resolved to a public, evidence-gated catalog record", which is
 * what the receipt says.
 *
 * Network is disabled by construction: global fetch is replaced with a thrower
 * before any step runs. The process only reads the job file and the catalog.
 */

import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const MAX_STEPS = 50;
const MAX_OUTPUT_BYTES = 200_000;

function fail(message) {
  process.stdout.write(JSON.stringify({ ok: false, error: message }));
  process.exit(1);
}

const jobPath = process.argv[2];
if (!jobPath) fail("usage: studio-exec.mjs <job.json>");

globalThis.fetch = () => {
  throw new Error("network is disabled in the Studio runtime");
};

let job;
try {
  job = JSON.parse(readFileSync(jobPath, "utf8"));
} catch (error) {
  fail(`could not read job: ${error instanceof Error ? error.message : String(error)}`);
}

const stableStringify = (value) => {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
};
const sha256 = (text) => `sha256:${createHash("sha256").update(text).digest("hex")}`;

let catalog;
try {
  catalog = JSON.parse(readFileSync(job.catalogPath, "utf8"));
} catch (error) {
  fail(`could not read catalog: ${error instanceof Error ? error.message : String(error)}`);
}

if (!Array.isArray(catalog?.entities)) fail("catalog has no entities array");
if (!Array.isArray(job?.workflow?.steps)) fail("workflow has no steps array");
if (job.workflow.steps.length === 0) fail("workflow has no steps");
if (job.workflow.steps.length > MAX_STEPS) fail(`workflow has more than ${MAX_STEPS} steps`);

const byId = new Map(catalog.entities.map((entity) => [entity.id, entity]));
const results = [];

for (const [index, step] of job.workflow.steps.entries()) {
  const position = index + 1;
  if (!step || typeof step.ref !== "string" || typeof step.kind !== "string") {
    fail(`step ${position} is malformed`);
  }
  const entity = byId.get(step.ref);
  if (!entity) fail(`step ${position} references "${step.ref}", which is not a public verified record`);
  if (entity.type !== step.kind) {
    fail(`step ${position} says "${step.kind}" but "${step.ref}" is a ${entity.type}`);
  }
  results.push({
    index,
    kind: step.kind,
    ref: step.ref,
    name: entity.name,
    type: entity.type,
    evidenceIds: entity.evidenceIds ?? [],
    evidenceCount: (entity.evidenceIds ?? []).length
  });
}

const payload = JSON.stringify(results);
if (Buffer.byteLength(payload) > MAX_OUTPUT_BYTES) fail("resolved output exceeds the size limit");

process.stdout.write(JSON.stringify({ ok: true, results, outputDigest: sha256(stableStringify(results)) }));
