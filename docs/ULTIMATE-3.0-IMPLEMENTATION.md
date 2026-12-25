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

## Open finding: evidence hashes that do not reproduce

The Proof Registry recomputes every evidence `contentHash` from its committed
snapshot using the convention the records were produced with — `sha256` over
the canonical (sorted-key) JSON of the snapshot object.

Result: **19 of 69 receipts reproduce, 50 do not.**

- The 19 that reproduce were all retrieved `2026-08-20`.
- The 50 that do not were all retrieved `2026-08-30`.
- No canonicalisation variant tried (snapshot-only, with `sourceUrl`/`retrievedAt`,
  insertion order, key subsets) produces the recorded hash for the 2026-08-30
  batch.

This is a real integrity gap and it is **not resolved**. The hashes were not
rewritten to make the check pass: the snapshot is the evidence, and silently
re-hashing it would destroy the only thing that lets a reader tell the
difference. Resolving it needs either the original snapshots the 2026-08-30
batch was hashed from, or a deliberate decision to recompute and re-date those
receipts.

Note also that the evidence hash binds the snapshot only — not `sourceUrl` and
not `retrievedAt`. A matching digest therefore proves the snapshot has not
changed; it does not prove which URL it came from or when it was fetched.

## Still open from the release gates

| Gate | State |
| --- | --- |
| Resolve verified security findings | Partly: review register added and wired, still empty. 50 non-reproducing hashes unresolved. |
| Deployment-specific security headers | **Not done.** `next.config.ts` `headers()` returns `[]` under `GITHUB_PAGES_STATIC=1` and GitHub Pages cannot send custom headers. Needs an edge (Cloudflare) rule, which is outside this repository. |
| Lockfile review | Not done — no dependency was added or changed by this work. |
| Browser checks | Not done in this environment. |
| Live TLS / redirects / GSC | Not done. |
| Dependency PRs #63–#71 | Untouched, still open. |

## Verification commands

```bash
npm ci
npm run typecheck
npm run lint
npm run test:unit
npm run verify:proof            # 69 receipts, 19 reproduce, 50 do not
npm run verify:proof-signature  # Ed25519 signature over the current digest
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
