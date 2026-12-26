import { getPublicEntityPath, publicEntities } from "@/lib/catalog";

export type DiscoveryDoc = {
  id: string;
  name: string;
  type: string;
  path: string;
  summary: string;
  developer: string;
  categories: string[];
  evidenceCount: number;
  /** Tokenised search text handed to the BM25 ranker. */
  text: string;
};

/**
 * Builds the discovery corpus from `publicEntities` — the same predicate the
 * sitemap and every HTML surface use. A pending entity is not searchable here
 * because it is not public anywhere else either.
 */
export function buildDiscoveryCorpus(): DiscoveryDoc[] {
  return publicEntities.map((entity) => ({
    id: entity.id,
    name: entity.name,
    type: entity.type,
    path: getPublicEntityPath(entity),
    summary: entity.summary,
    developer: entity.developer,
    categories: entity.categories,
    evidenceCount: entity.evidenceIds.length,
    text: [
      entity.name,
      entity.developer,
      entity.type,
      ...entity.categories,
      entity.summary,
      entity.indiaRelevance ?? "",
      ...Object.entries(entity.facts ?? {}).map(([key, value]) => `${key} ${Array.isArray(value) ? value.join(" ") : String(value)}`)
    ].join(" ")
  }));
}
