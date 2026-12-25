/**
 * Ultimate 3.0 module registry.
 *
 * Every module listed here has a real route under app/. `state` records how
 * much of the module is actually built, so the release-gates document and the
 * module index page cannot drift from the code:
 *
 *   "live"     — the module reads the verified public catalog and renders it.
 *   "protocol" — the module ships schema, tooling and validation, but no
 *                results are published because none exist yet. It must say so
 *                on its own page rather than imply data is present.
 */
export type UltimateModuleId =
  | "agent-atlas"
  | "trust-center"
  | "proof-registry"
  | "benchmark-lab"
  | "semantic-discovery"
  | "compare-pro"
  | "mcp-intelligence"
  | "agent-studio"
  | "market-intelligence"
  | "developer-platform"
  | "offline-pwa"
  | "research-hub"
  | "prompt-studio"
  | "india-ai-hub";

export type UltimateModuleState = "live" | "protocol";

export type UltimateModule = {
  id: UltimateModuleId;
  name: string;
  route: string;
  summary: string;
  state: UltimateModuleState;
  note: string;
};

export const ULTIMATE_MODULES: UltimateModule[] = [
  {
    id: "agent-atlas",
    name: "Agent Atlas",
    route: "/atlas",
    summary: "Interactive knowledge graph over the verified catalog.",
    state: "live",
    note: "Nodes are public verified entities; edges are category memberships. Every node links to its entity page."
  },
  {
    id: "trust-center",
    name: "Trust Center",
    route: "/trust-center",
    summary: "Source provenance and the security-finding review register.",
    state: "live",
    note: "Heuristic scan scores are shown as heuristics and are never described as a security certification."
  },
  {
    id: "proof-registry",
    name: "Proof Registry",
    route: "/proof",
    summary: "SHA-256 recomputation over every evidence snapshot, with Ed25519 registry signing.",
    state: "live",
    note: "The registry reports which recorded hashes reproduce. It does not rewrite a receipt to make it pass."
  },
  {
    id: "benchmark-lab",
    name: "Benchmark Lab",
    route: "/benchmark-lab",
    summary: "Evaluation protocol, result schema and a validator for reproducible runs.",
    state: "protocol",
    note: "No benchmark result is published. The validator rejects a result that is missing its inputs."
  },
  {
    id: "semantic-discovery",
    name: "Semantic Discovery",
    route: "/discovery",
    summary: "Evidence-backed retrieval with intent expansion over the public catalog.",
    state: "live",
    note: "BM25-style lexical ranking computed in the browser. Every result carries its evidence count."
  },
  {
    id: "compare-pro",
    name: "Compare Pro",
    route: "/compare-pro",
    summary: "Capability, pricing and deployment matrices for evidence-ready comparisons.",
    state: "live",
    note: "Only fields with a recorded fact are shown; an unrecorded field renders as 'unknown'."
  },
  {
    id: "mcp-intelligence",
    name: "MCP Intelligence",
    route: "/mcp-intelligence",
    summary: "Verified MCP servers, their canonical upstreams and verification state.",
    state: "live",
    note: "Source-linked is not the same as verified; both states are shown separately."
  },
  {
    id: "agent-studio",
    name: "Agent Studio",
    route: "/studio",
    summary: "Design a workflow against the catalog and export a validated run plan.",
    state: "live",
    note: "Design and validation run in the browser. Execution produces a run plan, not a live model call."
  },
  {
    id: "market-intelligence",
    name: "Market Intelligence",
    route: "/market",
    summary: "Ecosystem composition and evidence recency derived from the catalog.",
    state: "live",
    note: "Counts are computed from the public catalog at build time. No external market estimate is published."
  },
  {
    id: "developer-platform",
    name: "Developer Platform",
    route: "/developers",
    summary: "Versioned public JSON API and a CLI for the same endpoints.",
    state: "live",
    note: "Static JSON only. There is no request-time server, database or authentication."
  },
  {
    id: "offline-pwa",
    name: "Offline PWA",
    route: "/offline",
    summary: "Versioned service-worker caching with an offline discovery fallback.",
    state: "live",
    note: "The cache version is derived from the build; a new build replaces the old cache."
  },
  {
    id: "research-hub",
    name: "Research Hub",
    route: "/research-hub",
    summary: "Index of research routes with their reproducibility status.",
    state: "live",
    note: "A report stays noindex until its evidence bundle is reproducible."
  },
  {
    id: "prompt-studio",
    name: "Prompt Studio",
    route: "/prompt-studio",
    summary: "The existing prompt workspace, extended with import, export and templates.",
    state: "live",
    note: "Drafts stay in this browser's localStorage under the existing workspace key."
  },
  {
    id: "india-ai-hub",
    name: "India AI Hub",
    route: "/india-ai",
    summary: "Indian and Indic models, agents and language tooling from the verified catalog.",
    state: "live",
    note: "India relevance is a recorded fact field. It is not converted into a compliance claim."
  }
];

export const getUltimateModule = (id: UltimateModuleId): UltimateModule => {
  const found = ULTIMATE_MODULES.find((module) => module.id === id);
  if (!found) throw new Error(`Unknown Ultimate 3.0 module: ${id}`);
  return found;
};

export const countModulesByState = (): Record<UltimateModuleState, number> => ({
  live: ULTIMATE_MODULES.filter((module) => module.state === "live").length,
  protocol: ULTIMATE_MODULES.filter((module) => module.state === "protocol").length
});
