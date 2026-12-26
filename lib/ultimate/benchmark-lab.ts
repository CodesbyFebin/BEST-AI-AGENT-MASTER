/**
 * Benchmark Lab — protocol and validator, no results.
 *
 * There is no benchmark result on this site, and this module ships an empty
 * array on purpose. The validator exists so that a result cannot be published
 * without the inputs a third party needs to reproduce it.
 */

export const EVALUATION_FIELDS = [
  "id",
  "name",
  "task",
  "datasetUrl",
  "harnessCommit",
  "model",
  "seeds",
  "command",
  "ranAt",
  "results",
  "sourceUrl"
] as const;

export type BenchmarkEvaluation = {
  id: string;
  name: string;
  task: string;
  datasetUrl: string;
  harnessCommit: string;
  model: string;
  seeds: number[];
  command: string;
  ranAt: string;
  results: Record<string, number>;
  sourceUrl: string;
};

/** Published evaluations. Empty: no evaluation has a complete evidence bundle. */
export const EVALUATIONS: BenchmarkEvaluation[] = [];

export const PROTOCOL_STEPS = [
  "State the question and the population being evaluated.",
  "Publish the dataset URL and the exact harness commit.",
  "Record seeds, model version, hardware and execution budget.",
  "Publish the command that produced the result.",
  "Publish raw per-item outputs, not only an average.",
  "Label any number that comes from the publisher as publisher-reported."
] as const;

export type ValidationResult = { ok: boolean; errors: string[] };

const isUrl = (value: unknown): boolean => typeof value === "string" && /^https:\/\/\S+$/.test(value);

/**
 * A result is valid only when every required field is present and the fields
 * that make a run reproducible are non-empty. An aggregate score with no
 * dataset, harness commit or seeds is rejected.
 */
export function validateEvaluation(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, errors: ["Evaluation must be an object."] };
  }
  const value = input as Record<string, unknown>;

  for (const field of EVALUATION_FIELDS) {
    if (value[field] === undefined || value[field] === null || value[field] === "") {
      errors.push(`Missing required field: ${field}`);
    }
  }

  if (typeof value.id === "string" && !/^[a-z0-9-]+$/.test(value.id)) {
    errors.push("id must be lowercase letters, digits and hyphens.");
  }
  if (value.datasetUrl !== undefined && !isUrl(value.datasetUrl)) {
    errors.push("datasetUrl must be an https URL.");
  }
  if (value.sourceUrl !== undefined && !isUrl(value.sourceUrl)) {
    errors.push("sourceUrl must be an https URL.");
  }
  if (value.harnessCommit !== undefined && (typeof value.harnessCommit !== "string" || value.harnessCommit.length < 7)) {
    errors.push("harnessCommit must be a commit sha (at least 7 characters).");
  }
  if (!Array.isArray(value.seeds) || value.seeds.length === 0) {
    errors.push("seeds must be a non-empty array.");
  } else if (!value.seeds.every((seed) => typeof seed === "number" && Number.isFinite(seed))) {
    errors.push("seeds must contain numbers.");
  }
  if (value.results === undefined || typeof value.results !== "object" || value.results === null || Array.isArray(value.results)) {
    errors.push("results must be an object of metric name to number.");
  } else if (!Object.values(value.results as Record<string, unknown>).every((metric) => typeof metric === "number" && Number.isFinite(metric))) {
    errors.push("every results value must be a finite number.");
  }

  return { ok: errors.length === 0, errors };
}
