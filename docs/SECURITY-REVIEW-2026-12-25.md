# Source-backed security review — 2026-12-25

Scope: the code added for Ultimate 3.0 → 3.1 on PR #74 — the Studio runtime, the
evidence/envelope verifiers and the service worker. Every finding cites the file
it comes from and says whether it is fixed or open. This is a self-review by the
author of the code; it is not an independent audit.

## Studio runtime (`scripts/studio-run.mjs`, `scripts/lib/studio-exec.mjs`)

| # | Finding | Status |
| --- | --- | --- |
| S1 | `globalThis.fetch = () => { throw ... }` in the child only removes the global `fetch`. A module that imports `node:http` or `node:net` could still open a socket. | **Open** — not a sandbox. Mitigated only by the Node permission model (no `--allow-fs-read` for network configs) and the fact that the executor imports only `node:fs` and `node:crypto`. |
| S2 | Child filesystem access is restricted with `--experimental-permission --allow-fs-read=<executor> --allow-fs-read=<job> --allow-fs-read=<catalog>`. Verified locally: reading `/etc/hostname` under the same flags fails with `ERR_ACCESS_DENIED`. | **Fixed** (`8dee079`) |
| S3 | Caller-supplied `--timeout` and `--memory` were unbounded. Now 100–30000 ms and 32–256 MB; workflow ≤ 256 KB; catalog ≤ 16 MB; child stdout buffer 512 KB. | **Fixed** (`8dee079`) |
| S4 | `--max-old-space-size` limits the JS heap only, not total process memory. | **Open** — a real cgroup/rlimit would be needed. |
| S5 | Receipt write could overwrite an existing file. Now `flag: "wx"`, `mode: 0o600`. | **Fixed** (`8dee079`) |
| S6 | A private key readable by group/others was accepted. Now rejected on non-Windows (`mode & 0o077`). | **Fixed** (`8dee079`) |
| S7 | `--catalog` is caller-supplied and not authenticated. A caller can point the runner at any JSON with an `entities` array. | **Open** — the receipt records `workflowDigest` and the resolved steps, but not a catalog digest. |
| S8 | A receipt proves the signing identity attested to the resolved steps. It does not prove any model ran — the executor makes no model call. | **By design** — the wording on `/studio` and in the receipt statement says so. |

## Evidence and envelope verifiers

| # | Finding | Status |
| --- | --- | --- |
| E1 | The verifier originally trusted the public key, count and root from the manifest it was checking. | **Fixed** (`7971552`) — pinned `TRUSTED_KEY`, `TRUSTED_ROOT`, `TRUSTED_COUNT` in `scripts/evidence-envelopes.mjs`. |
| E2 | Chain truncation and key swap were not detected. | **Fixed** — count/root/key checkpoint; tests in `tests/envelope-tampering.test.mjs`. |
| E3 | The checkpoint is pinned inside the repository; whoever can edit the script can move the pin. | **Partly mitigated** — the manifest digest now has a GitHub build-provenance attestation (external record); the pin in the script is still a code-review control. |
| E4 | Receipt verification trusts the key history in the repo. | **Open** — same trust root as E3. |

## Service worker (`public/sw.js`)

| # | Finding | Status |
| --- | --- | --- |
| W1 | Activation deleted every origin cache, not just this app's. | **Fixed** (`abc4a84`) — only keys starting `bestaiagent-`. |
| W2 | Non-OK responses could be cached. | **Fixed** (`abc4a84`) — `if (response.ok)` guard. |
| W3 | Cache writes were not tied to the fetch event lifetime. | **Fixed** (`abc4a84`) — `event.waitUntil(...)`. |
| W4 | Install errors were swallowed (`.catch(() => self.skipWaiting())`). | **Fixed** (`abc4a84`) — the catch was removed so a failed install fails. |

## Dependency surface

`npm audit --omit=dev` → 0 vulnerabilities; full `npm audit` → 0 after
`npm audit fix` (11 dev-only advisories before). A CycloneDX SBOM is generated
in CI and attested with build provenance.

## What this review does not cover

No independent penetration test, no runtime sandbox escape analysis, no review of
the upstream repositories referenced by the heuristic agent-security scans (the
review register in `data/security-review-register.json` is still empty — those
reviews need someone to read the upstream code).
