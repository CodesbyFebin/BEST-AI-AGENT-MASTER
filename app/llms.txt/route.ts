import { markdownIndex } from "@/lib/discovery-docs";
import { SITE } from "@/lib/site";
import { trustPages } from "@/lib/trust";
import { ULTIMATE_MODULES } from "@/lib/ultimate/registry";

export const dynamic = "force-static";

export async function GET() {
  const trustLines = Object.keys(trustPages).map((slug) => `- ${SITE.url}/trust/${slug}`).join("\n");
  const text = `# BestAIAgent.in

Evidence-first, statically published directory of AI agents, models, frameworks, providers and MCP infrastructure. Content inclusion is not an endorsement.

Publication rule: discovery is not verification. Public entity detail pages require qualified evidence; unresolved historical URLs remain noindex or quarantined.

## About this directory
- Typed source records and a publication gate generate static content on GitHub Pages.
- Identity, product features, prices, performance and compliance require separate evidence.
- Unreviewed submissions and editorial drafts are not independently verified.

## Documentation (raw Markdown)
${markdownIndex}

## Core directories
- ${SITE.url}/agents
- ${SITE.url}/models
- ${SITE.url}/frameworks
- ${SITE.url}/providers
- ${SITE.url}/categories
- ${SITE.url}/compare
- ${SITE.url}/india
- ${SITE.url}/mcp

## Topic clusters
- ${SITE.url}/best-ai-agents
- ${SITE.url}/best-ai-agents/coding
- ${SITE.url}/coding-agents
- ${SITE.url}/coding-agents/open-source
- ${SITE.url}/coding-agents/cli
- ${SITE.url}/coding-agents/ide
- ${SITE.url}/coding-agents/local
- ${SITE.url}/coding-agents/self-hosted

## High-intent authority guides
- ${SITE.url}/cursor-pricing
- ${SITE.url}/github-copilot-pricing
- ${SITE.url}/claude-code-pricing
- ${SITE.url}/what-is-mcp
- ${SITE.url}/best-free-ai-agents
- ${SITE.url}/best-free-ai-coding-agents
- ${SITE.url}/ai-agent-benchmarks
- ${SITE.url}/ai-agent-rankings
- ${SITE.url}/coding-agents-hub
- ${SITE.url}/ai-agent-market-map
- ${SITE.url}/glossary-hub
- ${SITE.url}/tools
- ${SITE.url}/api-docs
- ${SITE.url}/verify

## Ultimate 3.0 modules
${ULTIMATE_MODULES.filter((module) => module.route !== "/offline").map((module) => `- ${SITE.url}${module.route} — ${module.name}: ${module.summary}`).join("\n")}

## Trust and methodology
- ${SITE.url}/methodology
- ${SITE.url}/editorial-policy
- ${SITE.url}/review-process
- ${SITE.url}/corrections
- ${SITE.url}/trust
${trustLines}

## Community marketplace submissions
- ${SITE.url}/submit — submit through a GitHub pull request
- ${SITE.url}/marketplace — browse editorially accepted records
- https://github.com/CodesbyFebin/BEST-AI-AGENT-MASTER/blob/main/submissions/TEMPLATE.yaml — YAML submission template

## Ownership, documentation, and companion ecosystem
- https://github.com/CodesbyFebin — project maintainer
- https://github.com/CodesbyFebin/BEST-AI-AGENT-MASTER/blob/main/AUTHORS.md — maintainer attribution
- https://github.com/CodesbyFebin/BEST-AI-AGENT-MASTER/blob/main/CITATION.cff — citation metadata
- https://github.com/CodesbyFebin/BEST-AI-AGENT-MASTER/blob/main/docs/wiki/README.md — repository wiki
- https://github.com/CodesbyFebin/Agentic-Marketplace — separate companion repository; no claimed runtime integration

## Buyer research
- ${SITE.url}/pricing — pricing methodology and uncertainty
- ${SITE.url}/alternatives — alternatives research
- ${SITE.url}/research — research hub

## Machine-readable
- ${SITE.url}/catalog.json — evidence-gated published catalog
- ${SITE.url}/catalog/intents.json — workspace intent metadata
- ${SITE.url}/catalog/reads.json — public read contracts
- ${SITE.url}/catalog/errors.json — error guidance
- ${SITE.url}/code/index.json — public code examples
- ${SITE.url}/llms-full.txt — extended public index
- ${SITE.url}/workspace — browser-local prompt templates
- ${SITE.url}/sitemap.xml — canonical indexable URL set

Hosting: GitHub Pages static export. The sitemap is a gated flat URL list; sitemap shards are not active. No guaranteed rankings, independent source rehash, live indexing counts or AI citations are implied.
`;

  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
