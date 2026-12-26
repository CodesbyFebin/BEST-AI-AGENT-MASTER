#!/usr/bin/env node
/**
 * Benchmark Lab validator.
 *
 *   node scripts/verify-benchmark-lab.mjs path/to/evaluation.json
 *
 * Mirrors validateEvaluation() in lib/ultimate/benchmark-lab.ts. A result that
 * is missing its dataset, harness commit or seeds is rejected — that is the
 * whole point of the gate.
 */

import { readFileSync } from "node:fs";

const REQUIRED = [
  "id", "name", "task", "datasetUrl", "harnessCommit", "model",
  "seeds", "command", "ranAt", "results", "sourceUrl"
];

const isUrl = (value) => typeof value === "string" && /^https:\/\/\S+$/.test(value);

export function validateEvaluation(input) {
  const errors = [];
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, errors: ["Evaluation must be an object."] };
  }
  for (const field of REQUIRED) {
    if (input[field] === undefined || input[field] === null || input[field] === "") {
      errors.push(`Missing required field: ${field}`);
    }
  }
  if (typeof input.id === "string" && !/^[a-z0-9-]+$/.test(input.id)) {
    errors.push("id must be lowercase letters, digits and hyphens.");
  }
  if (input.datasetUrl !== undefined && !isUrl(input.datasetUrl)) errors.push("datasetUrl must be an https URL.");
  if (input.sourceUrl !== undefined && !isUrl(input.sourceUrl)) errors.push("sourceUrl must be an https URL.");
  if (input.harnessCommit !== undefined && (typeof input.harnessCommit !== "string" || input.harnessCommit.length < 7)) {
    errors.push("harnessCommit must be a commit sha (at least 7 characters).");
  }
  if (!Array.isArray(input.seeds) || input.seeds.length === 0) {
    errors.push("seeds must be a non-empty array.");
  } else if (!input.seeds.every((seed) => typeof seed === "number" && Number.isFinite(seed))) {
    errors.push("seeds must contain numbers.");
  }
  if (input.results === undefined || typeof input.results !== "object" || input.results === null || Array.isArray(input.results)) {
    errors.push("results must be an object of metric name to number.");
  } else if (!Object.values(input.results).every((metric) => typeof metric === "number" && Number.isFinite(metric))) {
    errors.push("every results value must be a finite number.");
  }
  return { ok: errors.length === 0, errors };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = process.argv[2];
  if (!file) {
    console.error("Usage: node scripts/verify-benchmark-lab.mjs <evaluation.json>");
    process.exitCode = 2;
  } else {
    const parsed = JSON.parse(readFileSync(file, "utf8"));
    const entries = Array.isArray(parsed) ? parsed : [parsed];
    let failed = 0;
    for (const entry of entries) {
      const result = validateEvaluation(entry);
      if (result.ok) {
        console.log(`PASS ${entry.id ?? "(no id)"}`);
      } else {
        failed += 1;
        console.error(`FAIL ${entry.id ?? "(no id)"}: ${result.errors.join("; ")}`);
      }
    }
    process.exitCode = failed ? 1 : 0;
  }
}
