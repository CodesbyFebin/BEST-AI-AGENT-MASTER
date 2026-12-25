# Ultimate 3.0 → 3.1 release gates

Baseline: `ec85f7b` on main (CI 50378630300, Pages 50378630313 succeeded).
Upgrade branch: `feat/ultimate-3.0-intelligence`, PR #74 (draft).
Green on `dcac846` (CI 51832534204, Pages 51832534206) and on `5e4552c`
(CI 51837251999, Pages 51837252103).

## PR triage
- #70 and #69: proposed versions below current main; do not merge blindly.
- #71: align Node types with supported runtime.
- #66: reconcile React and React DOM together.
- #67: validate YAML major-version migration.
- #64: manually review heuristic findings; never imply certification.
- #63: retain pending editorial review and verify source hash.
- Full analysis: `docs/DEPENDENCY-RECONCILIATION-2026-12-25.md`.

## Required before release
- [ ] Resolve verified security findings, including deployment-specific headers and redirects.
  - [x] Evidence hash reproducibility — **resolved**. All 69 receipts reproduce. The 50 that did not were hashed with `python-sorted-spaced-v1`; the other 19 with `js-sorted-compact-v1`. No hash rewritten; verification now names the version (`lib/ultimate/canonicalization.ts`).
  - [x] Signed evidence envelopes — 69 envelopes in `data/evidence-envelopes.json`, chained and Ed25519-signed (identity `bestaiagent-proof-2026-12-r2`); `npm run verify:envelopes`.
  - [x] `.dhost/config.yml` removed; `*.tsbuildinfo` ignored and untracked (commits `289ac1f`, `0b0af3d`, `5e4552c`).
  - [ ] Review register is wired into `/trust-center` but still empty — no heuristic report has been manually reviewed.
  - [ ] **Open:** the six security headers are not sent on the live deployment. GitHub Pages cannot set them and `headers()` returns `[]` under `GITHUB_PAGES_STATIC=1`. See `infra/cloudflare/security-headers.md`; apply the edge rule, then `node scripts/verify-live-headers.mjs`.
- [x] Implement catalog graph, evidence registry, discovery, comparison, benchmark lab, MCP intelligence, workflow studio, public catalog API, CLI and offline PWA without fabricated data.
  - 14 modules live; Benchmark Lab ships protocol + validator with zero published results, and says so.
- [x] Preserve existing routes, catalog, editorial workflow and prompt workspace.
  - No existing route, entity, evidence record or the workspace storage key was changed.
- [ ] Run clean install, lint, typecheck, unit, integration, browser and production build checks.
  - `npm ci`, `typecheck`, `lint`, `test:unit` (17 tests), the verify scripts and the static export build pass locally (Node 20). `verify:gsc` fails locally only because Node 20 cannot import `.ts` — CI runs Node 22.
  - **Not run:** browser checks, integration checks.
- [ ] Verify apex and www TLS, redirects, canonical URLs, sitemap, robots, structured data, OG coverage, accessibility and measured performance.
  - **Not run** — the live host was unreachable from the build environment. New routes are in `app/sitemap.ts`; `/offline` is noindex and excluded.
- [ ] Review dependency lockfile changes and real integration evidence.
  - Reconciliation done as analysis; no dependency changed. #70 and #69 would downgrade `next` / `eslint-config-next`.
- [ ] Real secure Agent Studio execution.
  - Not done. A static export has no request-time server; Studio validates a workflow and emits a run plan.
- [ ] Reproducible benchmarks.
  - No result published. Protocol + validator only.
- [ ] Keep PR unmerged pending all checks and review.

This document records requirements, not implementation or test completion.
See `docs/ULTIMATE-3.0-IMPLEMENTATION.md` for the per-module state.
