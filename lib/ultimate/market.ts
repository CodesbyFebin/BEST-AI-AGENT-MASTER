import { evidence, getPublicCatalogStats, publicEntities } from "@/lib/catalog";

export type MarketIntelligence = {
  generatedFrom: "public-catalog";
  composition: { type: string; count: number }[];
  totals: { entities: number; evidenceReceipts: number; comparisons: number };
  developers: { developer: string; count: number }[];
  categories: { category: string; count: number }[];
  evidenceByMonth: { month: string; receipts: number }[];
  evidencePerEntity: { entity: string; receipts: number }[];
  releasesTracked: number;
};

/**
 * Everything here is counted from the public catalog at build time. There is
 * no external market estimate, no funding figure and no "market size" number:
 * this site has no sourced data for those, so it publishes none.
 *
 * "Release tracking" is reported as zero. The catalog records a retrieval date
 * per evidence receipt, not upstream release events, and a release feed would
 * need a source this repository does not have.
 */
export function buildMarketIntelligence(): MarketIntelligence {
  const stats = getPublicCatalogStats();

  const compositionCounts = new Map<string, number>();
  const developerCounts = new Map<string, number>();
  const categoryCounts = new Map<string, number>();
  const monthCounts = new Map<string, number>();

  for (const entity of publicEntities) {
    compositionCounts.set(entity.type, (compositionCounts.get(entity.type) ?? 0) + 1);
    developerCounts.set(entity.developer, (developerCounts.get(entity.developer) ?? 0) + 1);
    for (const category of entity.categories) {
      categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1);
    }
  }

  for (const record of evidence) {
    const month = record.retrievedAt.slice(0, 7);
    monthCounts.set(month, (monthCounts.get(month) ?? 0) + 1);
  }

  const perEntity = new Map<string, number>();
  for (const record of evidence) perEntity.set(record.entityId, (perEntity.get(record.entityId) ?? 0) + 1);

  return {
    generatedFrom: "public-catalog",
    composition: [...compositionCounts]
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count || a.type.localeCompare(b.type)),
    totals: {
      entities: stats.entities,
      evidenceReceipts: stats.evidenceReceipts,
      comparisons: stats.comparisons
    },
    developers: [...developerCounts]
      .map(([developer, count]) => ({ developer, count }))
      .sort((a, b) => b.count - a.count || a.developer.localeCompare(b.developer))
      .slice(0, 20),
    categories: [...categoryCounts]
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category))
      .slice(0, 20),
    evidenceByMonth: [...monthCounts]
      .map(([month, receipts]) => ({ month, receipts }))
      .sort((a, b) => a.month.localeCompare(b.month)),
    evidencePerEntity: [...perEntity]
      .map(([entity, receipts]) => ({ entity, receipts }))
      .sort((a, b) => b.receipts - a.receipts || a.entity.localeCompare(b.entity))
      .slice(0, 20),
    releasesTracked: 0
  };
}
