export const API_VERSION = "1";
export const API_BASE_PATH = "/api/v1";

/** Cache name shared with public/sw.js. tests/ultimate-modules.test.mjs asserts they match. */
export const PWA_CACHE = "bestaiagent-v1";

export type ApiEndpoint = {
  path: string;
  description: string;
  shape: string;
};

export const API_ENDPOINTS: ApiEndpoint[] = [
  {
    path: "/api/v1/index.json",
    description: "API index: version, endpoint list and catalog counts.",
    shape: "{ version, generatedFrom, endpoints[], counts{} }"
  },
  {
    path: "/api/v1/entities.json",
    description: "Public entities that passed the evidence gate.",
    shape: "{ version, count, entities[] }"
  },
  {
    path: "/api/v1/evidence.json",
    description: "Evidence receipts referenced by the public entities.",
    shape: "{ version, count, evidence[] }"
  },
  {
    path: "/api/v1/comparisons.json",
    description: "Evidence-ready comparisons only.",
    shape: "{ version, count, comparisons[] }"
  },
  {
    path: "/atlas/graph.json",
    description: "Agent Atlas nodes and edges.",
    shape: "{ nodes[], edges[], stats{} }"
  },
  {
    path: "/proof/registry.json",
    description: "Proof Registry: per-receipt SHA-256 recomputation results.",
    shape: "{ schemaVersion, asOf, digest, summary{}, records[] }"
  }
];

export type CliCommand = { command: string; description: string };

export const CLI_COMMANDS: CliCommand[] = [
  { command: "node scripts/bestaiagent-cli.mjs entities", description: "List public entities." },
  { command: "node scripts/bestaiagent-cli.mjs search <query>", description: "Rank entities for a query." },
  { command: "node scripts/bestaiagent-cli.mjs proof", description: "Show the Proof Registry summary." },
  { command: "node scripts/bestaiagent-cli.mjs --base <url> ...", description: "Point the CLI at a different deployment." }
];
