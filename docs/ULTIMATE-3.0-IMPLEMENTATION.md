# Ultimate 3.0 — implementation notes

Branch: `feat/ultimate-3.0-intelligence` · Draft PR #74
Baseline: `ec85f7b` (main CI 50378630300 and Pages 50378630313 both green)

This document records what was built, what it is built from, and what is still
open. It is the companion to `docs/ULTIMATE-3.0-RELEASE-GATES.md`, which lists
the requirements; this lists the state of each one.

## Modules

Every module has a real route under `app/`. `state` is the same value the
`lib/ultimate/registry.ts` registry carries, and the module index is generated
from that registry so the two cannot drift.

| Module | Route | State | Built from |
| --- | --- | --- | --- |
| Agent Atlas | `/atlas` | live | `publicEntities` + category membership |
| Trust Center | `/trust-center` | live | `evidence`, `data/agent-security-scans.json`, `data/security-review-register.json` |
| Proof Registry | `/proof` | live | `evidence` snapshots, recomputed SHA-256 |
| Benchmark Lab | `/benchmark-lab` | protocol | schema + validator, no results |
| Semantic Discovery | `/discovery` | live | `publicEntities`, BM25 in the browser |
| Compare Pro | `/compare-pro` | live | `publicIndexableComparisons` + `entity.facts` |
| MCP Intelligence | `/mcp-intelligence` | live | `entitiesByType("mcp-server")` + `lib/mcp.ts` |
| Agent Studio | `/studio` | live | `publicEntities` as selectable records |
| Market Intelligence | `/market` | live | counts from `publicEntities` + `evidence` |
| Developer Platform | `/developers` | live | `/api/v1/*` static JSON + CLI |
| Offline PWA | `/offline` | live | `public/sw.js`, `public/manifest.webmanifest` |
| Research Hub | `/research-hub` | live | `lib/ultimate/research-hub.ts` |
| Prompt Studio | `/prompt-studio` | live | `data/workspace-templates.json` |
| India AI Hub | `/india-ai` | live | `publicEntities` where `indiaRelevance` is recorded |

## Shared invariants

- **One gate.** Every module reads `publicEntities` / `publicIndexableComparisons`
  from `lib/catalog.ts`. Nothing re-derives "public" from its own filter.
- **Unknown stays unknown.** Compare Pro renders `unknown` for a field with no
  recorded fact instead of inferring one. Market Intelligence publishes no
  market-size number because there is no source for one.
- **No new fabrication surface.** No benchmark result, no security rating, no
  release feed, no "market estimate".
- **Static only.** Every JSON route is `force-static`. There is no request-time
  server, database or auth anywhere in the new code.
- **The offline page is noindex** and is the one module route deliberately kept
  out of the sitemap (a test asserts both halves).

## Resolved finding: the 50 "non-reproducing" evidence hashes

The Proof Registry recomputes every evidence `contentHash` from its committed
snapshot. On the first pass 19 of 69 reproduced and 50 did not.

**Resolution: all 69 reproduce.** The 50 were not forgeries — they were hashed
with a different canonicalization. Two conventions are in use:

| Canonicalization | Receipts | Retrieved |
| --- | --- | --- |
| `js-sorted-compact-v1` — `JSON.stringify`, sorted keys, no whitespace | 19 | 2026-08-20 |
| `python-sorted-spaced-v1` — Python `json.dumps(sort_keys=True)` defaults | 50 | 2026-08-30 |

Same snapshot, same SHA-256, different bytes: Python's default separators put a
space after each comma and colon, JS's do not. No hash was rewritten. The fix
is that verification now names the canonicalization version it used
(`lib/ultimate/canonicalization.ts`) instead of assuming one.

## Signed evidence envelopes

The raw `contentHash` binds the snapshot only — not `sourceUrl`, not
`retrievedAt`, not the entity, not the canonicalization. `data/evidence-envelopes.json`
adds those, chains each receipt to the one before it, and signs the result.

Each of the 69 envelopes binds: `receiptId`, `entityId`, `sourceUrl`,
`retrievedAt`, `canonicalization`, `snapshotDigest`, `recordedHash`,
`previousEnvelopeDigest`, `signingIdentity` — with an Ed25519 signature over
that digest. `rootDigest` is the last envelope's digest; the chain is checked
by `node scripts/evidence-envelopes.mjs --verify`.

A valid signature establishes **receipt integrity**: this snapshot, at this
timestamp, for this entity, from this URL, unchanged since signing. It does not
establish that the underlying source claim is accurate.

Signing identity `bestaiagent-proof-2026-12-r2` also signs the Proof Registry
digest (`data/proof-signature.json`). The private key was generated, used to
sign, and discarded; it is not in the repository or its history.

## RC9 follow-up

See [RC9 security gates](RC9-SECURITY-GATES.md) for the stricter Docker/cgroup production path, persistent key lifecycle, source-commit-pinned catalog attestation and retry-free browser qualification. The initial RC9 notes below describe the preceding implementation.

## RC10: restrictive CSP, XSS and robustness tests, reproducible packaging, accessibility audit

See `docs/RC10-QUALIFICATION-REPORT.md` for the full evidence table.

- **CSP** — `scripts/apply-csp.mjs` writes a meta Content-Security-Policy into every exported page: `script-src 'self'` plus sha256 hashes of that page's inline scripts, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`. No `upgrade-insecure-requests` in the meta policy — it breaks WebKit on localhost (run 51880043984).
- **XSS tests** — `tests/xss-regression.test.mjs`.
- **Robustness** — `tests/robustness.test.mjs`: step cap, oversized input, flag bounds, no receipt on failure, 4 concurrent runs, backup round-trip.
- **Backup** — `scripts/backup-evidence.mjs --create/--verify`.
- **Reproducible packaging** — `scripts/package-release.mjs` (sorted tar, epoch mtime, `gzip -n`) + `SHA256SUMS`; CI diffs two runs and attests the tarball.
- **Accessibility** — `scripts/audit-accessibility.mjs` static checks, 2,122 pages, 0 findings (not a full WCAG 2.2 AA qualification).
- **Not delivered** — real isolated AI inference; full WCAG 2.2 AA (axe); Lighthouse run; operator signing-key activation.

## RC9: fail-closed isolation, CPU rlimit, catalog attestation, live-header job, 12-module checks

- **Fail-closed isolation** — `studio-run.mjs` now refuses to run when `unshare --net` is unavailable unless `--allow-no-isolation` is passed (and the receipt then records `isolation: none`). Tested: with `PATH=/nonexistent` the runner exits non-zero with "OS-level network isolation is unavailable".
- **CPU rlimit** — the executor chain is wrapped in `prlimit --cpu=<ceil(timeout/1000)>` when `prlimit` exists (RLIMIT_CPU). `prlimit --as` was tried and rejected: V8 reserves a large address space and Node aborts with OOM. Total-process memory (cgroup v2) is still not enforced — `/sys/fs/cgroup` is not writable in this environment.
- **Catalog attestation** — CI now attests `out/catalog.json` with `actions/attest-build-provenance@v4` after the export build and verifies it with `gh attestation verify --signer-workflow ... --deny-self-hosted-runners`.
- **Live TLS + headers** — `scripts/verify-live-headers.mjs` also reports the TLS certificate (authorized, protocol, issuer, validity) and `ok` requires `tls.authorized`. A non-blocking CI job `live-headers` runs it against https://bestaiagent.in and uploads `live-headers.json`. The live host is unreachable from this sandbox (TLS handshake fails through the proxy), so the result comes from CI.
- **12 remaining module checks** — the browser workflow now also exercises atlas (click a node), trust-center, benchmark-lab, compare-pro (select), mcp-intelligence, studio (Add step), market, developers, research-hub, prompt-studio (Use example → Build prompt), india-ai, offline.
- 46 unit tests.

## RC8: network-namespace isolation, catalog digest, receipt verifier fix

- **OS-level network isolation** — `studio-run.mjs` probes `unshare --net --map-root-user`; when it works the executor runs in a new network namespace (loopback down — verified: `curl` exits 7 inside). The receipt records `runner.isolation` (`netns` or `none`). Filesystem: Node permission model allow-list. Memory: `--max-old-space-size`. CPU/time: wall-clock timeout. Total-process memory (cgroup) is still not enforced.
- **Authenticated catalog digest** (`ee96421`) — the runner hashes the catalog bytes, rejects a `--catalog-digest` mismatch, requires a digest for signed runs, and runs the executor against a private 0600 snapshot. The digest is inside the signed receipt body.
- **Verifier fix** — `verify-execution-receipt.mjs` now includes `catalogDigest` in the digest fields and rejects a missing/malformed digest. Without this a fresh RC8 receipt failed verification (reproduced locally).
- **Key rotation** — `bestaiagent-studio-2026-12` → `-r2` → `-r3` (active). Sample receipt re-signed by `-r3` with the new body; old entries retired in `data/proof-key-history.json`.
- **Interaction tests** — the browser workflow now also exercises the discovery search (type → submit → results) and the proof verifier button (recompute → result text).
- 45 unit tests (was 40).

## RC7: attestation verification, dependency resolution, benchmark, security review

- **Attestation verification** (`fd0a42c`, `c250e5b`) — `scripts/verify-attestations.sh` runs `gh attestation verify` for `data/evidence-envelopes.json` and `dependency-sbom.json` with `--signer-workflow` (the CI workflow) and `--deny-self-hosted-runners`; CI runs it after attesting. Passed in run 51857522736.
- **Dependency PRs** — #71 and #67 resolved in `a78b51a`: `@types/node` 26.6.5 → 22.20.8 (matches `engines.node: 22.x`), `js-yaml` 4.3.2 → 5.6.1. Both PRs commented and closed. All checks pass with the bumps.
- **Reproducible measurement** — `scripts/benchmark-routes.mjs` measures static payload per module route from `out/` (HTML raw/gzip, JS chunk count + total gzip, CSS). Raw output in `data/benchmark-results/route-payloads.json`; command recorded in the file; shown on `/benchmark-lab` labelled as a build measurement, not an agent evaluation. 15 routes, mean HTML gzip 10,624 B, mean JS gzip 185,106 B.
- **Security review** — `docs/SECURITY-REVIEW-2026-12-25.md`: source-backed findings for the Studio runtime, the evidence verifiers and the service worker, each with file and fixed/open status. Self-review, not an independent audit.

## RC6: build provenance, PWA cache upgrade, dependency reconciliation

- **Build provenance** — `ci.yml` now requests `id-token: write` + `attestations: write` and runs `actions/attest-build-provenance@v4` over `dependency-sbom.json` and `data/evidence-envelopes.json`. The attestation is stored by GitHub (Sigstore-backed) and verifiable with `gh attestation verify <file> --repo CodesbyFebin/BEST-AI-AGENT-MASTER` — an external anchor for the evidence manifest digest.
- **PWA cache upgrade** — the browser workflow rewrites `out/sw.js` cache name `bestaiagent-v1` → `bestaiagent-v2`, reloads, and asserts `caches.keys()` contains v2 and no longer contains v1, then continues the offline checks against v2. Restores sw.js in `finally`.
- **Dependency PR reconciliation** — #70, #69, #66 commented and closed as superseded; #71 and #67 commented and left open. See `docs/DEPENDENCY-RECONCILIATION-2026-12-25.md`.
- **RC6 runtime hardening (8dee079)** — Node permission model for the Studio child (`--experimental-permission --allow-fs-read` for executor/job/catalog), bounded timeout (100–30000 ms) and heap (32–256 MB), 256 KB workflow / 16 MB catalog input caps, 512 KB child output buffer, private-key file mode check, receipt write with `flag: "wx"` + `0600`.

## RC5: restricted Studio execution, execution receipts, route audit

- **Studio runtime** — `scripts/studio-run.mjs` validates a workflow, checks the permissions it asks for, spawns `scripts/lib/studio-exec.mjs` with `--max-old-space-size` and a timeout, resolves every step against `out/catalog.json`, and writes an execution receipt. Only `catalogRead: true`, `network: false`, `fsWrite: ["receipt"]` are granted; anything else is refused before the executor starts. Network is disabled in the child by replacing `fetch` with a thrower.
- **Execution receipts** — `data/sample-execution-receipt.json`, signed by `bestaiagent-studio-2026-12` (purpose `execution-receipt`). `scripts/verify-execution-receipt.mjs` recomputes `receiptDigest` and `outputDigest`, checks the signing identity is a registered, non-revoked `execution-receipt` key, and verifies the Ed25519 signature. 12 tests in `tests/execution-receipt.test.mjs` cover tampering, revoked keys, wrong-purpose keys, and permission/refusals.
- **Key purposes** — `data/proof-key-history.json` is schemaVersion 2; each key has a `purpose` (`evidence-envelope` | `execution-receipt`) and there is at most one active key per purpose. The envelope verifier now checks only envelope-purpose keys.
- **Route audit** — `scripts/audit-generated-routes.mjs` (RC5) now also checks `robots.txt` and `sitemap.xml`: every sitemap URL must have a generated page, none may be noindex, and origins must be canonical. Wired into CI after the build as `npm run audit:routes` (`--strict`). Current build: 2,122 routes, 0 findings, 542 sitemap URLs all resolve.
- **CI gates added** — `npm run verify:receipt` and `npm run audit:routes`.

A receipt says the steps resolved to those records under those limits and permissions. It does not say a model ran: the Studio runtime makes no model call.

## RC2 hardening

- **Checkpoint pinned** (`7971552`): the verifier no longer trusts the public key, count or root from the manifest it is checking. `TRUSTED_KEY`, `TRUSTED_ROOT`, `TRUSTED_COUNT` live in `scripts/evidence-envelopes.mjs`; a manifest that does not match is rejected outright.
- **Source receipts recomputed**: `--verify` rebuilds the expected envelopes from `lib/evidence.ts` and compares field by field, so an edited snapshot cannot pass on a stale stored digest.
- **Tampering tests**: `tests/envelope-tampering.test.mjs` — 11 cases (source URL, snapshot digest, signature, truncation, key swap, root change, attacker re-sign, independent digest recomputation). Verification logic is shared through `scripts/lib/envelope-check.mjs` so the CLI and the tests run the same checks.
- **Key lifecycle**: `data/proof-key-history.json` (active / retired / revoked), enforced by `--verify`; procedure in `docs/KEY-ROTATION.md`. One active key, `bestaiagent-proof-2026-12-r2`.
- **Private key writes** use `mode: 0o600` and `flag: "wx"` — no overwrite, not group/world readable.
- **Dependency audit**: `npm audit` found 11 dev-only advisories (1 critical, 2 high, 8 moderate; 0 production); `npm audit fix` brought it to 0 and touched `package-lock.json` only.

## Still open from the release gates

| Gate | State |
| --- | --- |
| Resolve verified security findings | Review register added and wired, still empty (no manual review done). Evidence hash finding resolved: 69/69 reproduce. |
| Deployment-specific security headers | **Not done.** GitHub Pages cannot send custom headers and `next.config.ts` `headers()` returns `[]` under static export. See `infra/cloudflare/security-headers.md` and `scripts/verify-live-headers.mjs`; the rule has to be applied on the Cloudflare account. |
| External trust anchor | **Not done.** The checkpoint is pinned inside the repository; an attacker who can rewrite the script can move the pin. Needs a signed tag or an externally published digest. |
| Dependency reconciliation | Reconciliation done as analysis — `docs/DEPENDENCY-RECONCILIATION-2026-12-25.md`. `npm audit fix` applied (lockfile only); #70/#69 would downgrade. |
| Browser checks | **Done in CI.** `.github/workflows/rc3-browser.yml` — chromium, firefox, webkit on ubuntu-24.04, playwright 1.58.2, run 51845185348 on `30a9ef0`. Not runnable locally (Chromium SIGTRAP here). |
| Offline PWA verification | **Done in CI** — service worker registers and controls the page; the cached route loads with the origin server killed; an uncached path falls back to `/offline/`. Cache-upgrade testing still open. |
| Live TLS / redirects / GSC | Not done — the live host was unreachable from the build environment. |
| Reproducible benchmarks | No result published; protocol + validator only. |
| Real secure Agent Studio execution | Not done — a static export has no request-time server; Studio validates and emits a run plan. |

## Verification commands

```bash
npm ci
npm run typecheck
npm run lint
npm run test:unit
npm run verify:proof            # 69 receipts, 69 reproduce
npm run verify:proof-signature  # Ed25519 signature over the current digest
npm run verify:envelopes        # chain + 69 envelope signatures
node scripts/verify-live-headers.mjs https://bestaiagent.in
node scripts/verify-benchmark-lab.mjs path/to/evaluation.json
GITHUB_PAGES_STATIC=1 npm run build
```

## Signing key custody

`data/proof-signature.json` carries an Ed25519 public key and a signature over
the current registry digest. The private key was generated, used once to sign,
and discarded; it is not in the repository or in its history. Re-signing after
a data change needs a new key:

```bash
node scripts/proof-sign.mjs --generate --key-out /path/to/private.pem
node scripts/proof-sign.mjs --verify
```

The browser verifier on `/proof` checks the same signature against the digest
computed live from the records, so a stale signature is visible rather than
silent.
