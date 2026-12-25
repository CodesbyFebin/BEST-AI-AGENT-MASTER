import { getPublicEntityPath, publicEntities } from "@/lib/catalog";

export type IndiaHubRecord = {
  id: string;
  name: string;
  type: string;
  path: string;
  developer: string;
  indiaRelevance: string;
  summary: string;
  languageCount: number | null;
  license: string | null;
  architecture: string | null;
  parameters: string | null;
};

export type IndiaHub = {
  records: IndiaHubRecord[];
  developers: { developer: string; count: number }[];
  withLanguageCount: number;
  maxLanguageCount: number | null;
};

const numeric = (value: unknown): number | null => (typeof value === "number" ? value : null);
const text = (value: unknown): string | null => (typeof value === "string" ? value : null);

/**
 * India AI Hub reads the same `publicEntities` array as everything else and
 * filters on a recorded fact field (`indiaRelevance`). It does not infer India
 * relevance from a name, a language or a developer's location, and it never
 * converts it into a compliance, residency or sovereignty claim.
 */
export function buildIndiaHub(): IndiaHub {
  const records: IndiaHubRecord[] = publicEntities
    .filter((entity) => Boolean(entity.indiaRelevance))
    .map((entity) => ({
      id: entity.id,
      name: entity.name,
      type: entity.type,
      path: getPublicEntityPath(entity),
      developer: entity.developer,
      indiaRelevance: entity.indiaRelevance ?? "",
      summary: entity.summary,
      languageCount: numeric(entity.facts?.languageCount),
      license: text(entity.facts?.license),
      architecture: text(entity.facts?.architecture),
      parameters: text(entity.facts?.parameters)
    }));

  const developerCounts = new Map<string, number>();
  for (const record of records) {
    developerCounts.set(record.developer, (developerCounts.get(record.developer) ?? 0) + 1);
  }

  const languageCounts = records
    .map((record) => record.languageCount)
    .filter((value): value is number => value !== null);

  return {
    records,
    developers: [...developerCounts]
      .map(([developer, count]) => ({ developer, count }))
      .sort((a, b) => b.count - a.count || a.developer.localeCompare(b.developer)),
    withLanguageCount: languageCounts.length,
    maxLanguageCount: languageCounts.length ? Math.max(...languageCounts) : null
  };
}
