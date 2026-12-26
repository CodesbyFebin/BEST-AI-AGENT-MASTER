# Ultimate 3.1 RC10 — qualification report (2026-12-26)

Branch: `feat/ultimate-3.0-intelligence`, head **`822320b`**, PR #74 (draft).
`main` unchanged at `ec85f7b`. No merge, tag or release.

## Verified baseline

`3655df7` (RC9 head) — CI `51861898207`, browser `51861898224`, Pages `51861898246`: all pass.

## RC10 commits

| Commit | What it does |
| --- | --- |
| `b379d38` | restrictive CSP (per-page inline-script hashes), XSS regression tests, robustness tests, reproducible packaging + SHA256SUMS, static accessibility audit, Node-version permission flag |
| `2c5111b` | browser smoke: console/pageerror diagnostics printed on failure |
| `822320b` | CSP fix: drop `upgrade-insecure-requests` from the meta policy (WebKit TLS failure — see below) |

## Results on `822320b`

| Workflow | Run | Result |
| --- | --- | --- |
| CI | `51880599808` | quality + live-security pass; lighthouse-optional skipped |
| Browser matrix | `51880599827` | chromium, firefox, webkit pass |
| GitHub Pages | `51880599826` | pass |

**WebKit reliability is still intermittent.** The 10/10 first-attempt gate passed on
`822320b` (run `51880599827`) but failed on later commits: pass 7/10 on `f9b1ff9`
(run `51881594042` — service worker not controlling after the cache upgrade,
"Connection refused"), pass 4/10 on `f316134` (run `51882741083` — the offline
navigation timed out). Chromium and Firefox passed every run. The post-kill
navigations now get 60 s instead of the 20 s default. This is a mitigation, not a
proven root cause: WebKit's service-worker activation/claim race after a cache
upgrade is not fixed.

Unit tests: **60/60** (local, Node 20; CI Node 22). Route audit: **2,122 routes, 0 findings**.
Static accessibility audit: **2,122 pages, 0 findings**. WebKit: **10/10 first-attempt PWA passes**.

## Workstream status

| Workstream | Status | Evidence |
| --- | --- | --- |
| Restrictive production CSP | Done | `scripts/apply-csp.mjs` — meta CSP on 2,122 pages; `script-src 'self'` + sha256 of that page's inline scripts (no `unsafe-inline`); `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `style-src 'self' 'unsafe-inline'`, `img-src 'self' data:`, `connect-src 'self'`. Route audit flags `missing-csp` and `csp-unsafe-inline-script`. Enforced in all three browsers in the browser matrix. |
| XSS regression tests | Done | `tests/xss-regression.test.mjs` (4 tests): only `components/JsonLd.tsx` uses `dangerouslySetInnerHTML` and escapes `<`; no `eval`/`new Function`/`innerHTML =`; CSP hashing + idempotence; built page has CSP and no inline event handlers / `javascript:` URLs. |
| Resource exhaustion tests | Done | `tests/robustness.test.mjs`: 51-step workflow refused; 300 KB workflow refused; `--timeout 50` and `--memory 16` refused; no receipt written on failure. |
| Concurrent execution | Done | 4 parallel `studio-run` runs each write their own receipt. |
| Crash recovery | Partial | A failed run leaves no receipt; the timeout path is covered by the runner's `SIGKILL` handling. No kill-the-runner-mid-write test. |
| Backup and restoration | Done | `scripts/backup-evidence.mjs --create/--verify`: 7 artefacts + SHA-256 manifest; tamper detected (test). |
| Reproducible packaging | Done | `scripts/package-release.mjs`: sorted tar, epoch mtime, `gzip -n`; two runs → same digest; CI diffs `release/SHA256SUMS` against `release-check/SHA256SUMS`. |
| CycloneDX SBOM | Done (RC5) | generated in CI, attested; `dependency-sbom.json`. |
| SHA-256 checksums | Done | `release/SHA256SUMS` produced and attested. |
| Signed build provenance | Done (RC6–RC9) | `actions/attest-build-provenance@v4` over the SBOM, evidence manifest, catalog and the release package; verified with `gh attestation verify --signer-workflow --deny-self-hosted-runners`. |
| Static accessibility audit | Done | `scripts/audit-accessibility.mjs`: lang, skip link, main landmark, one h1, img alt, button/control names — 2,122 pages, 0 findings. |
| Persistent encrypted signing-key provisioning | Code done, **activation blocked** | `scripts/provision-studio-key.mjs`, `scripts/rotate-studio-key.mjs`, `scripts/lib/studio-keys.mjs` (encrypted PKCS#8, 0600, O_NOFOLLOW, owner-only dir, passphrase ≥ 24 chars). Tests cover persistence, wrong passphrase, symlink refusal, rotation keeping the prior public identity. |
| Historical key compatibility | Done | retired keys remain in `data/proof-key-history.json`; the sample receipt still verifies against `bestaiagent-studio-2026-12-r3`; envelope keys unchanged (69 receipts verify). |
| Real isolated AI inference | **Not done** | The Studio runtime is catalog resolution only — it makes no model call. No model or inference runtime exists in this environment. Not mocked. |
| WCAG 2.2 AA qualification | **Partial** | Static checks only. No axe-core run, no colour-contrast or focus-order check, no screen-reader pass. |
| Lighthouse performance | **Not run** | `lighthouse-optional` job exists (`lighthouserc.cjs`, thresholds performance ≥ 0.90 etc.) but is skipped unless the repo variable is set. |
| Live TLS and security headers | Done (RC9) | CI `live-security`: TLS authorised, TLSv1.3, Let's Encrypt valid to 18 Mar 2027; 6/6 headers valid; no `x-powered-by`. The edge CSP is still only `upgrade-insecure-requests` — the restrictive policy is the in-page meta CSP. |

## The WebKit CSP failure (fixed)

Run `51880043984`: WebKit failed the discovery-search step while chromium and firefox passed.
Diagnostics (added in `2c5111b`) showed repeated
`Error performing TLS handshake: An unexpected TLS packet was received`.
A meta `upgrade-insecure-requests` directive upgrades `http://127.0.0.1` subresources to
`https://` in WebKit (Chromium and Firefox exempt localhost as a trustworthy origin), so the JS
chunks never loaded and hydration never ran. Removed the directive from the meta policy
(`822320b`); the edge sends it as a response header. All three engines pass again.

## Operator-dependent blockers (not bypassed)

1. **Production signing identity activation** — the `bestaiagent-studio-2026-12-r3` private key is
   unavailable. Activating a production identity needs the operator to run
   `provision-studio-key.mjs` / `rotate-studio-key.mjs` with a passphrase from their secret store,
   commit the new public entry to `data/proof-key-history.json`, and approve it. No key was
   regenerated, replaced or faked here.
2. **Trusted container image** — production isolation needs `STUDIO_IMAGE_ID` pinned to a locally
   built Node 22 image on a Docker host with cgroup v2.
3. **Catalog source commit** — `STUDIO_CATALOG_COMMIT` must come from an approved CI run.
4. **Edge CSP** — the response-header CSP is set at the edge, not in this repository.

## Honest assessment

Security, packaging and browser qualification are strong and evidence-backed on `822320b`.
Two requested items are **not** delivered: real isolated AI inference (no model exists in this
environment — the Studio runtime resolves catalog records and says so) and a full WCAG 2.2 AA
qualification (static checks only; axe/Lighthouse not run). A 100/100 engineering-quality claim is
not justified while those are open.
