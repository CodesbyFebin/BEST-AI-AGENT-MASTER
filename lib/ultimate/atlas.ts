import { getPublicEntityPath, publicEntities } from "@/lib/catalog";

export type AtlasNode = {
  id: string;
  label: string;
  kind: "entity" | "category";
  entityType?: string;
  path?: string;
  /** For entities: number of evidence receipts. For categories: number of members. */
  weight: number;
};

export type AtlasEdge = {
  source: string;
  target: string;
  kind: "category";
};

export type AtlasGraph = {
  nodes: AtlasNode[];
  edges: AtlasEdge[];
  stats: {
    entities: number;
    categories: number;
    edges: number;
    byType: Record<string, number>;
  };
};

export const entityNodeId = (entityId: string) => `entity:${entityId}`;
export const categoryNodeId = (category: string) => `category:${category}`;

/**
 * Builds the Atlas graph from the same `publicEntities` array every other
 * public surface reads. There is no second, separately-curated graph: if an
 * entity is not public it cannot appear as a node, and a category node exists
 * only because at least one public entity lists it.
 */
export function buildAtlasGraph(): AtlasGraph {
  const nodes: AtlasNode[] = [];
  const edges: AtlasEdge[] = [];
  const categoryMembers = new Map<string, number>();
  const byType: Record<string, number> = {};

  for (const entity of publicEntities) {
    nodes.push({
      id: entityNodeId(entity.id),
      label: entity.name,
      kind: "entity",
      entityType: entity.type,
      path: getPublicEntityPath(entity),
      weight: entity.evidenceIds.length
    });
    byType[entity.type] = (byType[entity.type] ?? 0) + 1;

    for (const category of entity.categories) {
      categoryMembers.set(category, (categoryMembers.get(category) ?? 0) + 1);
      edges.push({
        source: entityNodeId(entity.id),
        target: categoryNodeId(category),
        kind: "category"
      });
    }
  }

  for (const [category, members] of [...categoryMembers].sort((a, b) => a[0].localeCompare(b[0]))) {
    nodes.push({
      id: categoryNodeId(category),
      label: category,
      kind: "category",
      weight: members
    });
  }

  return {
    nodes,
    edges,
    stats: {
      entities: publicEntities.length,
      categories: categoryMembers.size,
      edges: edges.length,
      byType
    }
  };
}

/** Entities that list a category, used by the Atlas detail panel. */
export function membersOfCategory(category: string): { id: string; name: string; path: string; type: string }[] {
  return publicEntities
    .filter((entity) => entity.categories.includes(category))
    .map((entity) => ({
      id: entity.id,
      name: entity.name,
      path: getPublicEntityPath(entity),
      type: entity.type
    }));
}
