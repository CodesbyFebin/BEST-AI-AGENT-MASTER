# Ultimate 3.0 release gates

Baseline: ec85f7b6d1d40990debc44fd24d68d5225112283. Push CI 50378630300 and Pages 50378630313 succeeded. Runs 50814990461 and 50814990438 concern another SHA and require separate investigation.

## PR triage
- #70 and #69: proposed versions below current main; do not merge blindly.
- #71: align Node types with supported runtime.
- #66: reconcile React and React DOM together.
- #67: validate YAML major-version migration.
- #64: manually review heuristic findings; never imply certification.
- #63: retain pending editorial review and verify source hash.

## Required before release
- [ ] Resolve verified security findings, including deployment-specific headers and redirects.
- [ ] Implement catalog graph, evidence registry, discovery, comparison, benchmark lab, MCP intelligence, workflow studio, public catalog API, CLI and offline PWA without fabricated data.
- [ ] Preserve existing routes, catalog, editorial workflow and prompt workspace.
- [ ] Run clean install, lint, typecheck, unit, integration, browser and production build checks.
- [ ] Verify apex and www TLS, redirects, canonical URLs, sitemap, robots, structured data, OG coverage, accessibility and measured performance.
- [ ] Review dependency lockfile changes and real integration evidence.
- [ ] Keep PR unmerged pending all checks and review.

This document records requirements, not implementation or test completion.
