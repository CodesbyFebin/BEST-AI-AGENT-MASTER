/**
 * Canonicalization versions for evidence snapshots.
 *
 * Two conventions were used to hash the committed evidence receipts:
 *
 *   js-sorted-compact-v1     JSON.stringify with sorted keys, no whitespace
 *                            — `{"archived":false,"defaultBranch":"main"}`
 *   python-sorted-spaced-v1  Python json.dumps(sort_keys=True) defaults
 *                            — `{"archived": false, "defaultBranch": "main"}`
 *
 * The 19 receipts retrieved 2026-08-20 use the first; the 50 retrieved
 * 2026-08-30 use the second. Both are ordinary SHA-256 over a canonical
 * snapshot; neither is a forgery. Verification must name the version it used,
 * which is what this module is for.
 *
 * Pure functions — safe to import from a client component.
 */

export type CanonicalizationId = "js-sorted-compact-v1" | "python-sorted-spaced-v1";

export const CANONICALIZATION_IDS: CanonicalizationId[] = [
  "js-sorted-compact-v1",
  "python-sorted-spaced-v1"
];

export const CANONICALIZATION_DESCRIPTIONS: Record<CanonicalizationId, string> = {
  "js-sorted-compact-v1": "Sorted keys, JSON.stringify separators (no whitespace).",
  "python-sorted-spaced-v1": "Sorted keys, Python json.dumps(sort_keys=True) separators (', ' and ': ')."
};

/** Sorted keys, no whitespace — the form scripts/verify-catalog.mjs uses. */
export function serializeJsCompact(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(serializeJsCompact).join(",")}]`;
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${serializeJsCompact(record[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

/** Sorted keys, Python json.dumps defaults — `, ` and `: ` between tokens. */
export function serializePythonSpaced(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(serializePythonSpaced).join(", ")}]`;
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .sort()
      .map((key) => `${JSON.stringify(key)}: ${serializePythonSpaced(record[key])}`)
      .join(", ")}}`;
  }
  return JSON.stringify(value);
}

export function serializeCanonical(id: CanonicalizationId, value: unknown): string {
  return id === "python-sorted-spaced-v1" ? serializePythonSpaced(value) : serializeJsCompact(value);
}

export const isCanonicalizationId = (value: unknown): value is CanonicalizationId =>
  typeof value === "string" && (CANONICALIZATION_IDS as string[]).includes(value);
