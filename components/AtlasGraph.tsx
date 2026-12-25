"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

export type AtlasGraphNode = {
  id: string;
  label: string;
  kind: string;
  entityType?: string;
  path?: string;
  weight: number;
};

export type AtlasGraphEdge = { source: string; target: string };

type Position = { x: number; y: number };

const WIDTH = 960;
const HEIGHT = 720;

const TYPE_COLOUR: Record<string, string> = {
  agent: "#536dff",
  model: "#7c5cff",
  framework: "#12b886",
  provider: "#f08c00",
  "mcp-server": "#e64980"
};

const TYPE_LABEL: Record<string, string> = {
  agent: "AI agents",
  model: "Models",
  framework: "Frameworks",
  provider: "Providers",
  "mcp-server": "MCP servers"
};

/** Deterministic layout: a seeded ring, then a fixed number of spring steps. */
function layout(nodes: AtlasGraphNode[], edges: AtlasGraphEdge[]): Map<string, Position> {
  const count = nodes.length;
  const positions = nodes.map((_, index) => {
    const angle = (index / Math.max(count, 1)) * Math.PI * 2;
    const radius = 180 + (index % 7) * 14;
    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  });

  const indexOf = new Map(nodes.map((node, index) => [node.id, index]));

  for (let step = 0; step < 160; step += 1) {
    const cooling = 1 - step / 160;

    for (let i = 0; i < count; i += 1) {
      for (let j = i + 1; j < count; j += 1) {
        const dx = positions[i].x - positions[j].x;
        const dy = positions[i].y - positions[j].y;
        const distanceSquared = dx * dx + dy * dy + 0.01;
        const force = 4200 / distanceSquared;
        const fx = (dx / Math.sqrt(distanceSquared)) * force;
        const fy = (dy / Math.sqrt(distanceSquared)) * force;
        positions[i].x += fx * cooling;
        positions[i].y += fy * cooling;
        positions[j].x -= fx * cooling;
        positions[j].y -= fy * cooling;
      }
    }

    for (const edge of edges) {
      const a = indexOf.get(edge.source);
      const b = indexOf.get(edge.target);
      if (a === undefined || b === undefined) continue;
      const dx = positions[b].x - positions[a].x;
      const dy = positions[b].y - positions[a].y;
      const distance = Math.sqrt(dx * dx + dy * dy) + 0.01;
      const pull = (distance - 90) * 0.012 * cooling;
      positions[a].x += (dx / distance) * pull;
      positions[a].y += (dy / distance) * pull;
      positions[b].x -= (dx / distance) * pull;
      positions[b].y -= (dy / distance) * pull;
    }

    for (const position of positions) {
      position.x -= position.x * 0.004 * cooling;
      position.y -= position.y * 0.004 * cooling;
    }
  }

  const xs = positions.map((position) => position.x);
  const ys = positions.map((position) => position.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = Math.max(maxX - minX, 1);
  const spanY = Math.max(maxY - minY, 1);

  const scale = Math.min((WIDTH - 80) / spanX, (HEIGHT - 80) / spanY);
  const offsetX = (WIDTH - spanX * scale) / 2;
  const offsetY = (HEIGHT - spanY * scale) / 2;

  return new Map(
    nodes.map((node, index) => [
      node.id,
      {
        x: offsetX + (positions[index].x - minX) * scale,
        y: offsetY + (positions[index].y - minY) * scale
      }
    ])
  );
}

export function AtlasGraph({ nodes, edges }: { nodes: AtlasGraphNode[]; edges: AtlasGraphEdge[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [query, setQuery] = useState("");

  const positions = useMemo(() => layout(nodes, edges), [nodes, edges]);
  const nodeById = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return new Set(
      nodes
        .filter((node) => {
          if (typeFilter !== "all" && node.kind === "entity" && node.entityType !== typeFilter) return false;
          if (typeFilter !== "all" && node.kind === "category") return false;
          if (needle && !node.label.toLowerCase().includes(needle)) return false;
          return true;
        })
        .map((node) => node.id)
    );
  }, [nodes, typeFilter, query]);

  const selectedNode = selected ? nodeById.get(selected) ?? null : null;
  const selectedMembers = useMemo(() => {
    if (!selectedNode || selectedNode.kind !== "category") return [];
    return edges
      .filter((edge) => edge.target === selectedNode.id)
      .map((edge) => nodeById.get(edge.source))
      .filter((node): node is AtlasGraphNode => Boolean(node));
  }, [selectedNode, edges, nodeById]);

  const visibleEdges = edges.filter((edge) => visible.has(edge.source) && visible.has(edge.target));

  return (
    <div>
      <div className="atlasControls">
        <label>
          <span>Filter by type</span>
          <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
            <option value="all">All types</option>
            {Object.entries(TYPE_LABEL).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Find a node</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search labels"
          />
        </label>
      </div>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="atlasExplorer"
        role="img"
        aria-label={`Knowledge graph with ${nodes.length} nodes and ${edges.length} category edges`}
      >
        <g>
          {visibleEdges.map((edge) => {
            const from = positions.get(edge.source);
            const to = positions.get(edge.target);
            if (!from || !to) return null;
            return (
              <line
                key={`${edge.source}->${edge.target}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke="rgba(120,130,160,0.25)"
                strokeWidth={1}
              />
            );
          })}
        </g>
        <g>
          {nodes.map((node) => {
            const position = positions.get(node.id);
            if (!position || !visible.has(node.id)) return null;
            const isEntity = node.kind === "entity";
            const radius = isEntity ? Math.min(18, 6 + node.weight * 1.4) : 5;
            const colour = isEntity ? TYPE_COLOUR[node.entityType ?? ""] ?? "#5c6b8a" : "#a9b4c9";
            const active = selected === node.id;
            return (
              <g key={node.id}>
                <circle
                  cx={position.x}
                  cy={position.y}
                  r={radius}
                  fill={colour}
                  fillOpacity={isEntity ? 0.85 : 0.5}
                  stroke={active ? "#111" : "none"}
                  strokeWidth={active ? 2 : 0}
                  style={{ cursor: "pointer" }}
                  onClick={() => setSelected(node.id)}
                >
                  <title>{node.label}</title>
                </circle>
                {isEntity && radius >= 11 ? (
                  <text
                    x={position.x}
                    y={position.y + radius + 12}
                    textAnchor="middle"
                    fontSize={11}
                    fill="#4a5570"
                    style={{ pointerEvents: "none" }}
                  >
                    {node.label.length > 22 ? `${node.label.slice(0, 21)}…` : node.label}
                  </text>
                ) : null}
              </g>
            );
          })}
        </g>
      </svg>

      <div className="atlasDetail" aria-live="polite">
        {selectedNode ? (
          selectedNode.kind === "entity" ? (
            <>
              <h3>{selectedNode.label}</h3>
              <p>
                {TYPE_LABEL[selectedNode.entityType ?? ""] ?? selectedNode.entityType} ·{" "}
                {selectedNode.weight} evidence receipt{selectedNode.weight === 1 ? "" : "s"}
              </p>
              {selectedNode.path ? <Link href={selectedNode.path}>Open entity page →</Link> : null}
            </>
          ) : (
            <>
              <h3>{selectedNode.label}</h3>
              <p>Category · {selectedNode.weight} public entities</p>
              <ul>
                {selectedMembers.map((member) => (
                  <li key={member.id}>
                    {member.path ? <Link href={member.path}>{member.label}</Link> : member.label}
                  </li>
                ))}
              </ul>
            </>
          )
        ) : (
          <p>Select a node to see what it is. Entity nodes are public verified records; square nodes are categories.</p>
        )}
      </div>

      <details className="atlasMore">
        <summary>Accessible list of every node ({nodes.length})</summary>
        <table>
          <thead>
            <tr><th>Label</th><th>Kind</th><th>Weight</th></tr>
          </thead>
          <tbody>
            {nodes.map((node) => (
              <tr key={node.id}>
                <td>{node.path ? <Link href={node.path}>{node.label}</Link> : node.label}</td>
                <td>{node.kind === "entity" ? TYPE_LABEL[node.entityType ?? ""] ?? node.entityType : "category"}</td>
                <td>{node.weight}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
