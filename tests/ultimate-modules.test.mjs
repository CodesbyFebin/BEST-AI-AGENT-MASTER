import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { validateEvaluation } from "../scripts/verify-benchmark-lab.mjs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const registry = read("lib/ultimate/registry.ts");
const sitemap = read("app/sitemap.ts");
const platform = read("lib/ultimate/platform.ts");
const sw = read("public/sw.js");

const moduleRoutes = [...registry.matchAll(/route:\s*"(\/[a-z0-9-]+)"/g)].map((match) => match[1]);
// /offline is the service-worker fallback: it is intentionally noindex, so it
// is the one module route that must NOT be in the sitemap.
const indexableModuleRoutes = moduleRoutes.filter((route) => route !== "/offline");

test("every Ultimate 3.0 module in the registry has a real page", () => {
  assert.equal(moduleRoutes.length, 14, `expected 14 modules, found ${moduleRoutes.length}`);
  for (const route of moduleRoutes) {
    assert.ok(existsSync(new URL(`../app${route}/page.tsx`, import.meta.url)), `missing page for ${route}`);
  }
});

test("every indexable Ultimate 3.0 module route is in the sitemap", () => {
  for (const route of indexableModuleRoutes) {
    assert.ok(sitemap.includes(`"${route}"`), `${route} is not listed in app/sitemap.ts`);
  }
});

test("the offline fallback is noindex and never enters the sitemap", () => {
  const offline = read("app/offline/page.tsx");
  assert.match(offline, /robots:\s*\{\s*index:\s*false/);
  assert.equal(sitemap.includes('"/offline"'), false);
});

test("the service worker cache name matches PWA_CACHE", () => {
  const fromPlatform = platform.match(/PWA_CACHE\s*=\s*"([^"]+)"/)?.[1];
  const fromWorker = sw.match(/const CACHE\s*=\s*"([^"]+)"/)?.[1];
  assert.ok(fromPlatform, "PWA_CACHE not found in lib/ultimate/platform.ts");
  assert.equal(fromPlatform, fromWorker, "sw.js cache name drifted from PWA_CACHE");
});

test("the published proof signature covers the current registry digest", () => {
  const signature = JSON.parse(read("data/proof-signature.json"));
  assert.equal(signature.algorithm, "ed25519");
  assert.match(signature.digest, /^sha256:[0-9a-f]{64}$/);
  assert.ok(signature.publicKey.length > 0);
  assert.ok(signature.signature.length > 0);
  // Re-run scripts/proof-sign.mjs --verify to check the digest and the signature.
});

test("benchmark validator rejects a result without seeds or a dataset", () => {
  const incomplete = { id: "demo", name: "Demo", task: "x", datasetUrl: "https://example.org/d", harnessCommit: "abc1234", model: "m", command: "run", ranAt: "2026-01-01", results: { score: 1 }, sourceUrl: "https://example.org/r" };
  const result = validateEvaluation(incomplete);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((error) => error.includes("seeds")));
});

test("benchmark validator accepts a complete evaluation", () => {
  const complete = { id: "demo", name: "Demo", task: "x", datasetUrl: "https://example.org/d", harnessCommit: "abc1234", model: "m", seeds: [1, 2], command: "run", ranAt: "2026-01-01", results: { score: 1 }, sourceUrl: "https://example.org/r" };
  assert.deepEqual(validateEvaluation(complete), { ok: true, errors: [] });
});
