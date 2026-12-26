import { getPublicEntity, getPublicEntityPath, publicEntities, publicIndexableComparisons } from "@/lib/catalog";
import type { Entity } from "@/lib/catalog-types";

export type CompareField = {
  field: string;
  a: string;
  b: string;
  /** True when both sides recorded a value that differs. */
  differs: boolean;
  recorded: boolean;
};

export type CompareProEntry = {
  slug: string;
  title: string;
  a: { name: string; path: string; type: string; evidenceCount: number };
  b: { name: string; path: string; type: string; evidenceCount: number };
  fields: CompareField[];
  notes: string[];
  coverage: number;
};

const UNKNOWN = "unknown";

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return UNKNOWN;
  if (Array.isArray(value)) return value.length ? value.join(", ") : UNKNOWN;
  if (typeof value === "boolean") return value ? "yes" : "no";
  return String(value);
}

const side = (entity: Entity) => ({
  name: entity.name,
  path: getPublicEntityPath(entity),
  type: entity.type,
  evidenceCount: entity.evidenceIds.length
});

/**
 * Compare Pro is a fact matrix, not a score. A cell is only filled when the
 * entity carries a recorded `facts` value for that field; everything else is
 * literally "unknown". No cell is inferred from a summary, a name or a sibling
 * entity, and no comparison is given a winner.
 */
export function buildComparePro(): CompareProEntry[] {
  return publicIndexableComparisons.map((comparison) => {
    const a = getPublicEntity(comparison.a.type, comparison.a.slug);
    const b = getPublicEntity(comparison.b.type, comparison.b.slug);
    if (!a || !b) throw new Error(`Compare Pro: comparison ${comparison.slug} references a non-public entity`);

    const fields = [...new Set([...Object.keys(a.facts ?? {}), ...Object.keys(b.facts ?? {})])].sort();
    const rows: CompareField[] = fields.map((field) => {
      const aValue = a.facts?.[field];
      const bValue = b.facts?.[field];
      const aText = formatValue(aValue);
      const bText = formatValue(bValue);
      const recorded = aText !== UNKNOWN || bText !== UNKNOWN;
      return { field, a: aText, b: bText, differs: recorded && aText !== bText, recorded };
    });

    return {
      slug: comparison.slug,
      title: comparison.title,
      a: side(a),
      b: side(b),
      fields: rows,
      notes: comparison.notes,
      coverage: rows.length ? rows.filter((row) => row.recorded).length / rows.length : 0
    };
  });
}

export type FieldCoverage = { field: string; entities: number };

/**
 * How many public entities record a given fact field. This is the honest
 * measure of how comparable the catalog actually is right now.
 */
export function factFieldCoverage(): FieldCoverage[] {
  const counts = new Map<string, number>();
  for (const entity of publicEntities) {
    for (const field of Object.keys(entity.facts ?? {})) {
      counts.set(field, (counts.get(field) ?? 0) + 1);
    }
  }
  return [...counts]
    .map(([field, entities]) => ({ field, entities }))
    .sort((x, y) => y.entities - x.entities || x.field.localeCompare(y.field));
}

export const entitiesWithRecordedFacts = (): number =>
  publicEntities.filter((entity) => Object.keys(entity.facts ?? {}).length > 0).length;
