import { constants, openSync, closeSync, fstatSync, readFileSync } from "node:fs";
import { createPrivateKey, createPublicKey } from "node:crypto";

export function loadSigningKey(path, passphrase, production = false) {
  const fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  try {
    const st = fstatSync(fd);
    if (!st.isFile() || (st.mode & 0o077) || (process.getuid && st.uid !== process.getuid()) || st.size > 16384) {
      throw new Error("private key must be a bounded owner-only regular file");
    }
    const pem = readFileSync(fd, "utf8");
    if (production && (!pem.startsWith("-----BEGIN ENCRYPTED PRIVATE KEY-----") || !passphrase || passphrase.length < 24)) {
      throw new Error("production requires encrypted PKCS#8 and a passphrase of at least 24 characters");
    }
    const key = createPrivateKey({ key: pem, passphrase });
    if (key.asymmetricKeyType !== "ed25519") throw new Error("only Ed25519 signing keys are accepted");
    return key;
  } finally { closeSync(fd); }
}

export function publicKeyValue(key) {
  return Buffer.from(createPublicKey(key).export({ format: "jwk" }).x, "base64url").toString("base64");
}
