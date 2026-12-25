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
  - Review register added (`data/security-review-register.json`) and wired into `/trust-center`; it is empty, so every heuristic report still reads "unreviewed".
  - **Open:** 50 of 69 evidence `contentHash` values do not recompute from their committed snapshot (see `/proof` and `docs/ULTIMATE-3.0-IMPLEMENTATION.md`). Not rewritten.
  - **Open:** `headers()` returns `[]` under `GITHUB_PAGES_STATIC=1` and GitHub Pages cannot send custom headers — the six security headers are not applied on the live deployment. Needs an edge rule outside this repository.
- [x] Implement catalog graph, evidence registry, discovery, comparison, benchmark lab, MCP intelligence, workflow studio, public catalog API, CLI and offline PWA without fabricated data.
  - 14 modules live; Benchmark Lab ships protocol + validator with zero published results, and says so.
- [x] Preserve existing routes, catalog, editorial workflow and prompt workspace.
  - No existing route, entity, evidence record or the workspace storage key was changed.
- [ ] Run clean install, lint, typecheck, unit, integration, browser and production build checks.
  - `npm ci`, `typecheck`, `lint`, `test:unit`, the verify scripts and the static export build pass locally (Node 20). `verify:gsc` fails locally only because Node 20 cannot import `.ts` — CI runs Node 22.
  - **Not run:** browser checks, integration checks.
- [ ] Verify apex and www TLS, redirects, canonical URLs, sitemap, robots, structured data, OG coverage, accessibility and measured performance.
  - **Not run** — needs a live deployment. New routes are in `app/sitemap.ts`; `/offline` is noindex and excluded.
- [ ] Review dependency lockfile changes and real integration evidence.
  - No dependency was added or changed by this work.
- [ ] Keep PR unmerged pending all checks and review.

This document records requirements, not implementation or test completion.
See `docs/ULTIMATE-3.0-IMPLEMENTATION.md` for the per-module state.
