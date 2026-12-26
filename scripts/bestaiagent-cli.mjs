#!/usr/bin/env node
/**
 * BestAIAgent.in CLI — reads the versioned public API.
 *
 *   node scripts/bestaiagent-cli.mjs entities
 *   node scripts/bestaiagent-cli.mjs search "open source coding agent"
 *   node scripts/bestaiagent-cli.mjs proof
 *   node scripts/bestaiagent-cli.mjs --base http://localhost:3000 entities
 *
 * The API is static JSON, so the CLI is a thin fetch + format wrapper.
 */

const args = process.argv.slice(2);
const baseIndex = args.indexOf("--base");
const base = (baseIndex !== -1 ? args[baseIndex + 1] : "https://bestaiagent.in").replace(/\/$/, "");
const rest = baseIndex !== -1 ? [...args.slice(0, baseIndex), ...args.slice(baseIndex + 2)] : args;
const command = rest[0];

async function getJson(path) {
  const response = await fetch(`${base}${path}`);
  if (!response.ok) throw new Error(`${path} returned ${response.status}`);
  return response.json();
}

const tokens = (text) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ").filter((token) => token.length > 1);

function score(queryTokens, entity) {
  const haystack = tokens([entity.name, entity.summary, entity.developer, ...(entity.categories ?? [])].join(" "));
  let hits = 0;
  for (const queryToken of queryTokens) {
    if (haystack.includes(queryToken)) hits += 1;
  }
  return hits;
}

async function main() {
  if (!command) {
    console.error("Usage: node scripts/bestaiagent-cli.mjs [--base url] <entities|search|proof|index> [query]");
    process.exitCode = 2;
    return;
  }

  if (command === "index") {
    const index = await getJson("/api/v1/index.json");
    console.log(`API v${index.version} — ${index.counts.entities} entities, ${index.counts.evidenceReceipts} receipts`);
    for (const endpoint of index.endpoints) console.log(`  ${endpoint.path}`);
    return;
  }

  if (command === "entities") {
    const payload = await getJson("/api/v1/entities.json");
    for (const entity of payload.entities) {
      console.log(`${entity.type.padEnd(11)} ${entity.slug.padEnd(40)} ${entity.name}`);
    }
    console.log(`\n${payload.count} public entities (API v${payload.version})`);
    return;
  }

  if (command === "search") {
    const query = rest.slice(1).join(" ");
    if (!query) throw new Error("search needs a query");
    const payload = await getJson("/api/v1/entities.json");
    const queryTokens = tokens(query);
    const ranked = payload.entities
      .map((entity) => ({ entity, hits: score(queryTokens, entity) }))
      .filter((entry) => entry.hits > 0)
      .sort((a, b) => b.hits - a.hits || a.entity.name.localeCompare(b.entity.name))
      .slice(0, 10);
    if (!ranked.length) {
      console.log("No public entity matched.");
      return;
    }
    for (const { entity, hits } of ranked) {
      console.log(`${String(hits).padStart(2)}  ${entity.name} — ${entity.path ?? entity.slug}`);
    }
    return;
  }

  if (command === "proof") {
    const registry = await getJson("/proof/registry.json");
    console.log(`receipts: ${registry.summary.total}`);
    console.log(`reproduce: ${registry.summary.reproduces}`);
    console.log(`do not reproduce: ${registry.summary.doesNotReproduce}`);
    console.log(`digest: ${registry.digest}`);
    return;
  }

  console.error(`Unknown command: ${command}`);
  process.exitCode = 2;
}

main().catch((error) => {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
});
