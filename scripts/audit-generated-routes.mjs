#!/usr/bin/env node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
const root = process.argv[2] ?? "out";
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
  const tags = [...html.matchAll(/<(?:meta|link)\b[^>]*>/gi)].map(m => Object.fromEntries([...m[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(a => [a[1].toLowerCase(), a[2] ?? a[3]])));
  const meta = name => tags.find(t => t.name === name || t.property === name)?.content;
  const canonical = tags.find(t => t.rel === "canonical")?.href;
  const noindex = /(?:^|[,\s])noindex(?:$|[,\s])/i.test(meta("robots") ?? "");
  const issues = [];
  if (!/<title>[^<]+<\/title>/i.test(html)) issues.push("missing-title");
  if (!noindex && !meta("description")) issues.push("missing-description");
  if (!noindex && !canonical) issues.push("missing-canonical");
  if (canonical) {
    try { if (new URL(canonical).origin !== "https://bestaiagent.in") issues.push("noncanonical-origin"); }
    catch { issues.push("invalid-canonical"); }
  }
  const headings = [...html.matchAll(/<h1(?:\s|>)/gi)].length;
  if (headings !== 1) issues.push("h1-count:" + headings);
  for (const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { JSON.parse(match[1]); } catch { issues.push("invalid-jsonld"); }
  }
  report.push({path, noindex, canonical, issues, openGraph: !!meta("og:title"), description: !!meta("description")});
}
if (!report.length) throw new Error("No generated HTML found");
console.log(JSON.stringify({routes: report.length, routesWithFindings: report.filter(r => r.issues.length).length, report}, null, 2));
if (process.argv.includes("--strict") && report.some(r => r.issues.length)) process.exitCode = 1;
