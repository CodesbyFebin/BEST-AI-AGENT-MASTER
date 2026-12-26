# Production security headers — edge configuration

Status: **open**. Nothing in this file has been applied; it documents what the
deployment needs and where it has to happen.

## Why the repository cannot set these itself

- The site is a static export on GitHub Pages (`GITHUB_PAGES_STATIC=1`).
- `next.config.ts` defines six headers, but `headers()` returns `[]` when the
  static export flag is set, and Next warns that `headers` is not applied with
  `output: export`.
- GitHub Pages has no mechanism for custom response headers: there is no
  `_headers` support, no server config, and no way to set them from a workflow.

So as deployed, the six headers are **not sent**. The config in
`next.config.ts` only takes effect on a Node/Vercel-style deployment, which is
not the live target.

## Where they have to be set

`AGENTS.md` records that `www → apex` is handled by a Cloudflare edge rule, so
Cloudflare sits in front of GitHub Pages. The same edge is the place to add the
response headers, with a **Response Header Transform Rule** (Rules → Transform
Rules → Modify Response Header) for `https://bestaiagent.in/*`:

| Header | Value |
| --- | --- |
| `Strict-Transport-Security` | `max-age=31536000` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `X-Frame-Options` | `DENY` |

A `Content-Security-Policy` is deliberately **not** listed yet: Next.js injects
inline hydration scripts, so a CSP needs a nonce or hash plan and a browser pass
before it can be enabled. Adding `script-src 'unsafe-inline'` to make it pass
would not be worth the header.

## How to prove it is done

```bash
node scripts/verify-live-headers.mjs https://bestaiagent.in
```

The script fetches the live origin, prints what is actually returned, and exits
non-zero when any required header is missing or when `x-powered-by` is exposed.

## What this does not cover

- `www.bestaiagent.in` — check it with `npm run audit:live-hosts`; the redirect
  rule and the header rule are separate edge rules.
- Per-path policies (e.g. a stricter CSP for `/api/*`) — none are proposed here.

No hosting expenditure is required for this: Cloudflare Transform Rules on the
existing plan cover it. That is a configuration change on the account, not a
repository change, so it cannot be done from a pull request.
