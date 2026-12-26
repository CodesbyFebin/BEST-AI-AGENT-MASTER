import { entitiesByType, getPublicEntityPath } from "@/lib/catalog";
import { mcpClusters, mcpServers } from "@/lib/mcp";

export type VerifiedMcpServer = {
  id: string;
  name: string;
  path: string;
  developer: string;
  summary: string;
  categories: string[];
  evidenceCount: number;
  sourceUrl: string;
};

export type SourceLinkedMcpServer = {
  slug: string;
  name: string;
  sourceUrl: string;
  status: string;
  note: string;
};

export type McpIntelligence = {
  verified: VerifiedMcpServer[];
  sourceLinked: SourceLinkedMcpServer[];
  clusters: { name: string; description: string }[];
  counts: {
    verified: number;
    sourceLinked: number;
    total: number;
    statuses: Record<string, number>;
  };
};

/**
 * Two distinct tiers, kept distinct:
 *
 *   verified      — an MCP server entity that passed the public evidence gate
 *                   (primary receipt + recomputable snapshot hash).
 *   sourceLinked  — a directory entry that only records a canonical upstream
 *                   URL. It has not been through the evidence gate and the
 *                   page says so next to every row.
 */
export function buildMcpIntelligence(): McpIntelligence {
  const verified: VerifiedMcpServer[] = entitiesByType("mcp-server").map((entity) => ({
    id: entity.id,
    name: entity.name,
    path: getPublicEntityPath(entity),
    developer: entity.developer,
    summary: entity.summary,
    categories: entity.categories,
    evidenceCount: entity.evidenceIds.length,
    sourceUrl: entity.sourceUrl
  }));

  const sourceLinked: SourceLinkedMcpServer[] = mcpServers.map((server) => ({
    slug: server.slug,
    name: server.name,
    sourceUrl: server.sourceUrl,
    status: server.status,
    note: server.note
  }));

  const statuses: Record<string, number> = {};
  for (const server of sourceLinked) statuses[server.status] = (statuses[server.status] ?? 0) + 1;

  return {
    verified,
    sourceLinked,
    clusters: mcpClusters.map(([name, description]) => ({ name, description })),
    counts: {
      verified: verified.length,
      sourceLinked: sourceLinked.length,
      total: verified.length + sourceLinked.length,
      statuses
    }
  };
}
