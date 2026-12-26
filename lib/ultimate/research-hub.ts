export type ResearchReport = {
  slug: string;
  title: string;
  topic: string;
  /** Always "noindex" today: no report has a reproducible evidence bundle yet. */
  indexing: "noindex";
  missing: string[];
};

/**
 * Mirrors the two preserved research routes in app/research. They stay noindex
 * because their evidence bundles are still being rebuilt — see the existing
 * /research page for the publication bar. This hub adds the per-report list of
 * what is still missing rather than presenting them as finished research.
 */
export const RESEARCH_REPORTS: ResearchReport[] = [
  {
    slug: "state-of-ai-agents-india-2026",
    title: "State of AI agents in India 2026",
    topic: "India",
    indexing: "noindex",
    missing: ["Raw dataset and sampling frame", "Measurement method", "Reproducible outputs"]
  },
  {
    slug: "voice-latency-report",
    title: "Voice latency report",
    topic: "Voice",
    indexing: "noindex",
    missing: ["Audio conditions and sample rate", "Latency definition", "Processing path and hardware", "Raw outputs"]
  }
];

export const RESEARCH_PUBLICATION_BAR = [
  "Stated method: what was measured and how",
  "Raw inputs, or a link to them",
  "Conditions: hardware, model version, date",
  "Outputs a third party could reproduce"
] as const;
