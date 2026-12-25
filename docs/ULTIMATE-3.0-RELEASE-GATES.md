# Ultimate 3.0 → 3.1 release gates

Baseline: `ec85f7b` on main (CI 50378630300, Pages 50378630313 succeeded).
Upgrade branch: `feat/ultimate-3.0-intelligence`, PR #74 (draft).

Green on every commit since:
`dcac846` (51832534204 / 51832534206) · `5e4552c` (51837251999 / 51837252103) ·
`917ae3d` (51838196280 / 51838196265) · `7971552` (51838661741 / 51838661695).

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
  - [x] Evidence hash reproducibility — resolved. All 69 receipts reproduce; the split was two canonicalizations (`js-sorted-compact-v1` 19, `python-sorted-spaced-v1` 50).
  - [x] Signed evidence envelopes — 69 envelopes, chained, Ed25519-signed; `npm run verify:envelopes`.
  - [x] Evidence checkpoint hardening (`7971552`) — pinned key, root and count; source receipts recomputed; unauthorized key rejected; `0600` + `wx` key writes.
  - [x] Tampering tests — 11 tests in `tests/envelope-tampering.test.mjs`; the verifier logic is shared via `scripts/lib/envelope-check.mjs`.
  - [x] Signing key lifecycle — `data/proof-key-history.json` (active/retired/revoked), enforced by the verifier; procedure in `docs/KEY-ROTATION.md`.
  - [x] Dependency security audit — `npm audit` reported 11 dev-only advisories (1 critical, 2 high, 8 moderate; 0 production). `npm audit fix` applied: **0 vulnerabilities**; lockfile only.
  - [ ] Review register is wired into `/trust-center` but still empty — no heuristic report has been manually reviewed.
  - [ ] **Open:** the six security headers are not sent on the live deployment. GitHub Pages cannot set them and `headers()` returns `[]` under `GITHUB_PAGES_STATIC=1`. See `infra/cloudflare/security-headers.md`; apply the edge rule, then `node scripts/verify-live-headers.mjs`.
  - [ ] **Open:** the checkpoint is pinned inside the repository. An external trust anchor is still needed.
- [x] Implement catalog graph, evidence registry, discovery, comparison, benchmark lab, MCP intelligence, workflow studio, public catalog API, CLI and offline PWA without fabricated data.
  - 14 modules live; Benchmark Lab ships protocol + validator with zero published results, and says so.
- [x] Preserve existing routes, catalog, editorial workflow and prompt workspace.
  - No existing route, entity, evidence record or the workspace storage key was changed.
- [ ] Run clean install, lint, typecheck, unit, integration, browser and production build checks.
  - `npm ci`, `typecheck`, `lint`, `test:unit` (28 tests), the verify scripts and the static export build pass locally (Node 20). `verify:gsc` fails locally only because Node 20 cannot import `.ts` — CI runs Node 22.
  - **Browser checks: pass in CI** (`.github/workflows/rc3-browser.yml`, run 51845185348 on `30a9ef0` — chromium, firefox and webkit). Not runnable locally (Chromium SIGTRAP here).
  - **Not run:** integration checks.
- [ ] Verify apex and www TLS, redirects, canonical URLs, sitemap, robots, structured data, OG coverage, accessibility and measured performance.
  - **Not run** — the live host was unreachable from the build environment.
- [x] Chromium, Firefox and WebKit tests; offline PWA verification.
  - `rc3-browser.yml` on `ubuntu-24.04` with playwright 1.58.2: 15 static routes return 200 with a visible h1; service worker registers and controls the page; the cached route loads with the origin dead; an uncached path falls back to `/offline/`. Passes on all three engines (run 51845185348).
  - Not covered: interaction coverage, cache-upgrade testing.
- [ ] Review dependency lockfile changes and real integration evidence.
  - Reconciliation done as analysis; `npm audit fix` changed the lockfile only (0 vulnerabilities after). #70 and #69 would downgrade `next` / `eslint-config-next`.
- [ ] Real secure Agent Studio execution.
  - Not done. A static export has no request-time server; Studio validates a workflow and emits a run plan.
- [ ] Reproducible benchmarks.
  - No result published. Protocol + validator only.
- [ ] Keep PR unmerged pending all checks and review.

This document records requirements, not implementation or test completion.
See `docs/ULTIMATE-3.0-IMPLEMENTATION.md` for the per-module state.
