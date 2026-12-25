#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const [id, filename] = process.argv.slice(2);
const history = JSON.parse(readFileSync(new URL("../data/proof-key-history.json", import.meta.url), "utf8"));
if (!id || !filename || history.keys.some(k => k.keyId === id)) throw new Error("specify a new unused key ID and secure absolute key path");
const old = history.keys.filter(k => k.purpose === "execution-receipt" && k.status === "active");
if (old.length !== 1) throw new Error("expected exactly one existing active execution identity");
const result = spawnSync(process.execPath, [fileURLToPath(new URL("./provision-studio-key.mjs", import.meta.url)), id, filename], { encoding: "utf8" });
if (result.status !== 0) throw new Error(result.stderr || "key provisioning failed");
const entry = JSON.parse(result.stdout);
Object.assign(old[0], { status: "retired", retiredAt: entry.createdAt, supersededBy: id, reason: "Operator rotation to a persistently managed encrypted identity." });
history.keys.push(entry);
console.log(JSON.stringify(history, null, 2));
