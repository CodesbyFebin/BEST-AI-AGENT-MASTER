#!/usr/bin/env node
/**
 * Static accessibility audit of the exported HTML.
 *
 *   node scripts/audit-accessibility.mjs out [--strict]
 *
 * Checks the machine-verifiable WCAG 2.2 AA basics that a static scan can
 * actually decide: document language, skip link, one h1, image alt text,
 * accessible names for buttons and form controls, and the presence of the
 * `main` landmark. It is NOT a full WCAG 2.2 AA qualification — colour
 * contrast, focus order and screen-reader behaviour need a real browser and
 * a human check (see docs/RC10-QUALIFICATION-REPORT.md).
 */

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2] ?? "out";
const strict = process.argv.includes("--strict");

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (entry.isFile() && entry.name.endsWith(".html")) yield path;
  }
}

const report = [];
for (const path of walk(root)) {
  const html = readFileSync(path, "utf8");
  const issues = [];

  if (!/<html[^>]+lang="[^"]+"/.test(html)) issues.push("missing-lang");
  if (!/href="#main"/.test(html)) issues.push("missing-skip-link");
  if (!/id="main"/.test(html)) issues.push("missing-main-landmark");
  if ((html.match(/<h1(?:\s|>)/g) ?? []).length !== 1) issues.push("h1-count");

  for (const match of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/\balt=/.test(match[0])) issues.push("img-missing-alt");
  }

  for (const match of html.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)) {
    const text = match[1].replace(/<[^>]+>/g, "").trim();
    if (!text && !/aria-label=/.test(match[0])) issues.push("button-no-name");
  }

  // A control needs an accessible name: aria-label, aria-labelledby, an id that
  // a <label for> points at, or being wrapped in a <label>.
  const labelFor = new Set([...html.matchAll(/<label[^>]+for="([^"]+)"/g)].map((m) => m[1]));
  const wrappedInputs = new Set(
    [...html.matchAll(/<label\b[^>]*>([\s\S]*?)<\/label>/g)].flatMap((m) =>
      [...m[1].matchAll(/<(?:input|select|textarea)\b[^>]*>/g)].map((i) => i[0])
    )
  );
  for (const match of html.matchAll(/<(?:input|select|textarea)\b[^>]*>/g)) {
    const tag = match[0];
    if (/type="hidden"/.test(tag)) continue;
    const id = tag.match(/\bid="([^"]+)"/)?.[1];
    const named = /aria-label=|aria-labelledby=/.test(tag) || (id && labelFor.has(id)) || wrappedInputs.has(tag);
    if (!named) issues.push("control-no-name");
  }

  report.push({ path, issues });
}

const withFindings = report.filter((entry) => entry.issues.length);
const counts = {};
for (const entry of withFindings) for (const issue of entry.issues) counts[issue] = (counts[issue] ?? 0) + 1;

console.log(JSON.stringify({ pages: report.length, pagesWithFindings: withFindings.length, counts, sample: withFindings.slice(0, 5) }, null, 2));
if (strict && withFindings.length) process.exitCode = 1;
