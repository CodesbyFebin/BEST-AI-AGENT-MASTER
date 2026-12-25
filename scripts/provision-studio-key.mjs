#!/usr/bin/env node
import { generateKeyPairSync } from "node:crypto";
import { writeFileSync, realpathSync, statSync } from "node:fs";
import { dirname, resolve, relative, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { publicKeyValue } from "./lib/studio-keys.mjs";

const [id, filename] = process.argv.slice(2);
const passphrase = process.env.STUDIO_KEY_PASSPHRASE;
if (!/^bestaiagent-studio-[a-z0-9-]{4,64}$/.test(id ?? "") || !filename || !passphrase || passphrase.length < 24) {
  throw new Error("Usage: STUDIO_KEY_PASSPHRASE=<secret> node scripts/provision-studio-key.mjs <new-key-id> <absolute-key-path>");
}
if (!isAbsolute(filename)) throw new Error("key path must be absolute");
const parent = realpathSync(dirname(filename));
const root = realpathSync(fileURLToPath(new URL("..", import.meta.url)));
const rel = relative(root, parent);
if (!rel.startsWith("..") || !rel) throw new Error("store keys outside the repository");
const st = statSync(parent);
if ((st.mode & 0o077) || (process.getuid && st.uid !== process.getuid())) throw new Error("key directory must be owner-only");
const { privateKey } = generateKeyPairSync("ed25519");
writeFileSync(resolve(parent, filename.split("/").at(-1)), privateKey.export({ type: "pkcs8", format: "pem", cipher: "aes-256-cbc", passphrase }), { mode: 0o600, flag: "wx" });
console.log(JSON.stringify({ keyId: id, purpose: "execution-receipt", algorithm: "ed25519", publicKey: publicKeyValue(privateKey), status: "active", createdAt: new Date().toISOString().slice(0, 10), retiredAt: null, supersededBy: null }, null, 2));
