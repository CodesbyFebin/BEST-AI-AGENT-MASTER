/**
 * Shared helpers for the evidence scripts (proof-sign.mjs, evidence-envelopes.mjs).
 *
 * Reads lib/evidence.ts and lib/recovery-evidence.ts directly — these scripts
 * must not depend on the Next.js build, so the registry they check is parsed
 * from source rather than imported.
 */

import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const ROOT = new URL("../../", import.meta.url);

export function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export function serializePythonSpaced(value) {
  if (Array.isArray(value)) return `[${value.map(serializePythonSpaced).join(", ")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}: ${serializePythonSpaced(value[key])}`).join(", ")}}`;
  }
  return JSON.stringify(value);
}

export const CANONICALIZATION_IDS = ["js-sorted-compact-v1", "python-sorted-spaced-v1"];

export function serializeCanonical(id, value) {
  return id === "python-sorted-spaced-v1" ? serializePythonSpaced(value) : stableStringify(value);
}

export const sha256 = (text) => `sha256:${createHash("sha256").update(text).digest("hex")}`;

export function detectCanonicalization(snapshot, recordedHash) {
  for (const id of CANONICALIZATION_IDS) {
    if (sha256(serializeCanonical(id, snapshot)) === recordedHash) return id;
  }
  return null;
}

export function loadEvidence() {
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

export { ROOT };
