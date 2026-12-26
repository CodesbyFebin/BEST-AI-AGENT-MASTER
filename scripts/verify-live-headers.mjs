#!/usr/bin/env node
/**
 * Live security-header check.
 *
 *   node scripts/verify-live-headers.mjs [https://bestaiagent.in]
 *
 * GitHub Pages cannot send custom response headers, and next.config.ts
 * `headers()` returns [] under GITHUB_PAGES_STATIC=1. The headers below are
 * therefore expected to come from the edge (Cloudflare) — see
 * infra/cloudflare/security-headers.md. This script is the evidence step: it
 * reports what the live host actually sends.
 *
 * Network dependent. Exit code 1 when a required header is missing.
 */

const origin = (process.argv[2] ?? "https://bestaiagent.in").replace(/\/$/, "");
const url = `${origin}/`;

const REQUIRED = [
  "strict-transport-security",
  "x-content-type-options",
  "referrer-policy",
  "permissions-policy",
  "cross-origin-opener-policy",
  "x-frame-options"
];

const controller = new AbortController();
const timer = setTimeout(() => controller.abort(), 15000);

try {
  const response = await fetch(url, { method: "GET", redirect: "follow", signal: controller.signal });
  clearTimeout(timer);

  const missing = REQUIRED.filter((header) => !response.headers.get(header));
  const poweredBy = response.headers.get("x-powered-by");
  const invalid = [];
  const hsts = /(?:^|;)\s*max-age=(\d+)(?:;|$)/i.exec(response.headers.get("strict-transport-security") ?? "");
  if (!hsts || Number(hsts[1]) < 31536000) invalid.push("strict-transport-security");
  for (const [header, pattern] of [
    ["x-content-type-options", /^nosniff$/i],
    ["referrer-policy", /^(strict-origin-when-cross-origin|no-referrer)$/i],
    ["permissions-policy", /(?=.*camera=\(\))(?=.*microphone=\(\))(?=.*geolocation=\(\))/i],
    ["cross-origin-opener-policy", /^same-origin$/i],
    ["x-frame-options", /^DENY$/i]
  ]) if (!pattern.test(response.headers.get(header) ?? "")) invalid.push(header);

  const report = {
    url,
    status: response.status,
    finalUrl: response.url,
    headers: Object.fromEntries(REQUIRED.map((header) => [header, response.headers.get(header)])),
    contentSecurityPolicy: response.headers.get("content-security-policy"),
    xPoweredBy: poweredBy,
    missing,
    invalid,
    ok: response.ok && new URL(response.url).protocol === "https:" && new URL(response.url).origin === new URL(origin).origin && missing.length === 0 && invalid.length === 0 && !poweredBy
  };

  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) {
    if (missing.length) console.error(`Missing headers: ${missing.join(", ")}`);
    if (poweredBy) console.error(`x-powered-by is exposed: ${poweredBy}`);
    process.exitCode = 1;
  }
} catch (error) {
  clearTimeout(timer);
  console.error(`Could not reach ${url}: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 2;
}
