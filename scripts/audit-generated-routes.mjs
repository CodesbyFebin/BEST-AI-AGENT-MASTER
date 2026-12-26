#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync } from "node:fs";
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
  if (!/<meta http-equiv="Content-Security-Policy"/.test(html)) issues.push("missing-csp");
  if (/script-src[^;]*'unsafe-inline'/.test(html)) issues.push("csp-unsafe-inline-script");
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

// ---- crawler files: robots.txt and sitemap.xml must agree with the pages on disk ----
const crawlerIssues = [];
const noindexPaths = new Set(report.filter(r => r.noindex).map(r => r.path));

const robotsPath = join(root, "robots.txt");
if (!existsSync(robotsPath)) crawlerIssues.push("missing-robots.txt");
else if (!/Sitemap:\s*https:\/\/bestaiagent\.in\/sitemap\.xml/.test(readFileSync(robotsPath, "utf8"))) {
  crawlerIssues.push("robots.txt does not point at the canonical sitemap");
}

const sitemapPath = join(root, "sitemap.xml");
let sitemapUrls = [];
if (!existsSync(sitemapPath)) crawlerIssues.push("missing-sitemap.xml");
else {
  const xml = readFileSync(sitemapPath, "utf8");
  sitemapUrls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim());
  if (!sitemapUrls.length) crawlerIssues.push("sitemap.xml has no <loc> entries");
  for (const loc of sitemapUrls) {
    let url;
    try { url = new URL(loc); } catch { crawlerIssues.push("sitemap invalid URL: " + loc); continue; }
    if (url.origin !== "https://bestaiagent.in") { crawlerIssues.push("sitemap foreign origin: " + loc); continue; }
    const rel = url.pathname.endsWith("/") ? join(root, url.pathname, "index.html") : join(root, url.pathname);
    if (!existsSync(rel)) crawlerIssues.push("sitemap URL has no generated page: " + loc);
    else if (noindexPaths.has(rel)) crawlerIssues.push("sitemap URL is noindex: " + loc);
  }
}

const crawler = { robots: existsSync(robotsPath), sitemap: existsSync(sitemapPath), sitemapUrls: sitemapUrls.length, issues: crawlerIssues };
const findings = report.filter(r => r.issues.length).length;
console.log(JSON.stringify({routes: report.length, routesWithFindings: findings, crawler, report}, null, 2));
if (process.argv.includes("--strict") && (findings || crawlerIssues.length)) process.exitCode = 1;
