export const SITE = {
  name: "BestAIAgent.in",
  url: "https://bestaiagent.in",
  description: "Evidence-first authority graph for AI agents, models, frameworks, providers and MCP infrastructure."
} as const;

export function absolute(path: string) {
  return `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;
}

const historicalGlossaryLinks: Readonly<Record<string, string>> = {
  "/glossary/few-shot-learning": "/what-is-few-shot-learning",
  "/glossary/quantization": "/what-is-model-quantization",
  "/glossary/least-privilege-access": "/glossary/ai-agent-permission-scoping"
};

export function resolveEditorialLink(href: string) {
  return historicalGlossaryLinks[href] ?? href;
}
