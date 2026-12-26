#!/usr/bin/env node
/**
 * Apply a restrictive Content-Security-Policy to the exported static HTML.
 *
 *   node scripts/apply-csp.mjs out
 *
 * GitHub Pages cannot send response headers and the static export has no
 * server, so the policy travels as a <meta http-equiv="Content-Security-Policy">
 * in each page's <head>. That is a real enforcement mechanism for the
 * directives a meta tag supports (script-src, style-src, img-src, connect-src,
 * object-src, base-uri, form-action). frame-ancestors is NOT supported in meta
 * and is covered by the X-Frame-Options: DENY response header instead.
 *
 * Next.js inlines its hydration payload (self.__next_f.push(...)) in <script>
 * tags. Rather than allow 'unsafe-inline' for scripts, the exact content of
 * every inline script on the page is hashed (sha256) and listed. A page's
 * policy therefore allows only the scripts that page actually contains.
 */

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const root = process.argv[2] ?? "out";

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (entry.isFile() && entry.name.endsWith(".html")) yield path;
  }
}

const INLINE_SCRIPT = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;

function policyFor(html) {
  const hashes = new Set();
  for (const match of html.matchAll(INLINE_SCRIPT)) {
    const content = match[1];
    if (!content) continue;
    hashes.add(`'sha256-${createHash("sha256").update(content).digest("base64")}'`);
  }
  const scriptSrc = ["'self'", ...hashes].join(" ");
  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'"
    // No upgrade-insecure-requests here: the edge sends it as a response
    // header, and in WebKit a meta directive upgrades http://127.0.0.1
    // subresources to https:// (Chromium and Firefox exempt localhost as a
    // trustworthy origin), which broke hydration against the local test
    // server — run 51880043984.
  ].join("; ");
}

let pages = 0;
let skipped = 0;
let maxHashes = 0;

for (const path of walk(root)) {
  const html = readFileSync(path, "utf8");
  if (html.includes('http-equiv="Content-Security-Policy"')) {
    skipped += 1;
    continue;
  }
  const head = html.indexOf("<head");
  if (head === -1) throw new Error(`no <head> in ${path}`);
  const headEnd = html.indexOf(">", head);
  if (headEnd === -1) throw new Error(`malformed <head> in ${path}`);

  const policy = policyFor(html);
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}">`;
  writeFileSync(path, html.slice(0, headEnd + 1) + meta + html.slice(headEnd + 1));
  pages += 1;
  maxHashes = Math.max(maxHashes, (policy.match(/'sha256-/g) ?? []).length);
}

if (!pages && !skipped) throw new Error(`no HTML found under ${root}`);
console.log(`CSP applied to ${pages} pages (${skipped} already had one); max inline-script hashes on a page: ${maxHashes}`);
