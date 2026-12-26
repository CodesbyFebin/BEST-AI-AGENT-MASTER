# Dependency reconciliation — 2026-12-25

Scope: the five open Dependabot pull requests on `CodesbyFebin/BEST-AI-AGENT-MASTER`,
checked against the current `feat/ultimate-3.0-intelligence` head (`5e4552c`) and
against the npm registry on 2026-12-25.

No dependency was changed by this pass. The table records what each PR would do
and why it should not be merged as-is.

## Current vs proposed vs latest

| PR | Package | PR change | Current | Latest on npm | Verdict |
| --- | --- | --- | --- | --- | --- |
| #71 | `@types/node` | 26.6.5 → 26.6.6 | 26.6.5 | 26.6.12 (22.x: 22.20.8) | Stale and misaligned — see below |
| #70 | `next` | ^16.3.3 → ^16.4.5 | 16.5.3 | 16.5.3 | Superseded — the PR would downgrade |
| #69 | `eslint-config-next` | 16.2.6 → 16.4.5 | 16.5.3 | 16.5.3 | Superseded — the PR would downgrade |
| #67 | `js-yaml` | 4.3.2 → 5.5.0 | 4.3.2 | 5.6.1 (4.x: 4.3.3) | Major bump; PR target already stale |
| #66 | `react`, `@types/react` | react 19.2.0 → 19.3.1; @types/react 19.1.11 → 19.3.0 | react 19.3.1, @types/react 19.1.11 | react 19.3.1, @types/react 19.3.4 | React half already landed; types half stale |

## Notes per PR

- **#71 `@types/node`** — the PR moves 26.6.5 → 26.6.6, but 26.6.12 is current and
  the repository's `engines.node` is `22.x`. `@types/node` majors track the Node
  major, so 26.x types a runtime this project does not use. Aligning to
  `@types/node@22.20.8` is a deliberate change, not a Dependabot bump.
- **#70 / #69** — main is already on `next@16.5.3` and `eslint-config-next@16.5.3`.
  Both PRs were opened against an older base and would move those packages
  backwards. Close as superseded.
- **#67 `js-yaml`** — a major bump (4 → 5). The PR targets 5.5.0 while 5.6.1 is
  current. A major version of a config parser needs a migration check and a
  regression run; it should not be merged on the Dependabot signal alone.
- **#66 `react` / `@types/react`** — `react` is already 19.3.1 on main, so the
  React half of the PR is a no-op. `@types/react` is still 19.1.11 while 19.3.4
  is current. `react-dom` is 19.3.1 and must stay in step with `react`.

## Not covered by any open PR

| Package | Current | Latest | Note |
| --- | --- | --- | --- |
| `eslint` | 9.35.0 | 10.17.0 (9.x: 9.39.5) | Major upgrade, no PR |
| `typescript` | 5.9.2 | 7.1.2 (5.x: 5.9.3) | Major upgrade, no PR |
| `@types/react-dom` | 19.1.7 | 19.3.0 | No PR |

## Recommended order

1. Close #70 and #69 as superseded (they would downgrade `next` and
   `eslint-config-next`).
2. Close #66 and re-open a single PR for `@types/react` + `@types/react-dom`
   together at the current major.
3. Close #71 and decide separately whether `@types/node` should be pinned to
   the 22.x line that matches `engines.node`.
4. Handle #67 (`js-yaml` major) as its own change with a migration check.

None of these were applied here: each needs a lockfile regeneration and a full
`npm run verify` run, and the major-version ones need a browser pass this
environment cannot do.

## Actions taken (2026-12-25)

| PR | Action | Reason |
| --- | --- | --- |
| #70 `next` | commented + **closed** | would downgrade 16.5.3 → 16.4.5 |
| #69 `eslint-config-next` | commented + **closed** | would downgrade 16.5.3 → 16.4.5 |
| #66 `react` / `@types/react` | commented + **closed** | React half already landed (19.3.1); the `@types` half is stale |
| #71 `@types/node` | commented, left open | target stale; should align to the 22.x line that matches `engines.node` |
| #67 `js-yaml` | commented, left open | major bump; needs migration check + regression run |

No dependency version was changed in `package.json` by this reconciliation.
Closed PRs can be reopened if the decision is reversed.
