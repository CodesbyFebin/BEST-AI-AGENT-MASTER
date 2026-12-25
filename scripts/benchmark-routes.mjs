#!/usr/bin/env node
/**
 * Reproducible measurement: static payload per module route.
 *
 *   node scripts/benchmark-routes.mjs out data/benchmark-results/route-payloads.json
 *
 * For each of the 15 public module routes it records the HTML size, the gzip
 * size, how many JS chunks the page references and their total size, and the
 * CSS size. Everything is measured from the built `out/` directory — no
 * estimate, no model, no external service.
 *
 * Re-run it against a fresh build and the numbers are comparable: same inputs,
 * same command. The output carries the command and the route list so a reader
 * can check it.
 */

import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join, dirname } from "node:path";

const root = process.argv[2] ?? "out";
const outFile = process.argv[3] ?? "data/benchmark-results/route-payloads.json";

const ROUTES = [
  "/",
  "/atlas/",
  "/trust-center/",
  "/proof/",
  "/benchmark-lab/",
  "/discovery/",
  "/compare-pro/",
  "/mcp-intelligence/",
  "/studio/",
  "/market/",
  "/developers/",
  "/offline/",
  "/research-hub/",
  "/prompt-studio/",
  "/india-ai/"
];

const gzipBytes = (buffer) => gzipSync(buffer, { level: 9 }).length;
const toDisk = (urlPath) => join(root, urlPath.replace(/^\//, ""));

function measureRoute(route) {
  const htmlPath = join(root, route, "index.html");
  if (!existsSync(htmlPath)) throw new Error(`missing generated page for ${route}: ${htmlPath}`);

  const html = readFileSync(htmlPath, "utf8");
  const htmlBytes = Buffer.byteLength(html);
  const htmlGzipBytes = gzipBytes(Buffer.from(html));

  const scripts = [...html.matchAll(/<script[^>]+src="(\/_next\/static\/[^"]+)"/g)].map((match) => match[1]);
  const styles = [...html.matchAll(/<link[^>]+href="(\/_next\/static\/[^"]+\.css)"/g)].map((match) => match[1]);

  let scriptBytes = 0;
  let scriptGzipBytes = 0;
  for (const src of new Set(scripts)) {
    const file = toDisk(src);
    if (!existsSync(file)) continue;
    const buffer = readFileSync(file);
    scriptBytes += buffer.length;
    scriptGzipBytes += gzipBytes(buffer);
  }

  let cssBytes = 0;
  for (const href of new Set(styles)) {
    const file = toDisk(href);
    if (existsSync(file)) cssBytes += statSync(file).size;
  }

  return {
    route,
    htmlBytes,
    htmlGzipBytes,
    scriptCount: new Set(scripts).size,
    scriptBytes,
    scriptGzipBytes,
    cssBytes
  };
}

const routes = ROUTES.map(measureRoute);
const total = (key) => routes.reduce((sum, entry) => sum + entry[key], 0);
const mean = (key) => Math.round(total(key) / routes.length);

const result = {
  schemaVersion: 1,
  task: "static-payload-per-route",
  command: "node scripts/benchmark-routes.mjs out data/benchmark-results/route-payloads.json",
  measuredFrom: "out/ (GITHUB_PAGES_STATIC=1 npm run build)",
  units: "bytes",
  routes,
  summary: {
    routeCount: routes.length,
    htmlBytesTotal: total("htmlBytes"),
    htmlGzipBytesTotal: total("htmlGzipBytes"),
    scriptBytesTotal: total("scriptBytes"),
    scriptGzipBytesTotal: total("scriptGzipBytes"),
    htmlGzipBytesMean: mean("htmlGzipBytes"),
    scriptGzipBytesMean: mean("scriptGzipBytes")
  }
};

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, `${JSON.stringify(result, null, 2)}\n`);
console.log(`measured ${routes.length} routes -> ${outFile}`);
console.log(JSON.stringify(result.summary));
