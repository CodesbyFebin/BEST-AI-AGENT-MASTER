import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";

const ROOT = new URL("..", import.meta.url).pathname;

function* sourceFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* sourceFiles(path);
    else if (/\.(ts|tsx)$/.test(entry.name)) yield path;
  }
}

test("no unsafe HTML sink in app code except the escaped JSON-LD block", () => {
  const sinks = [];
  for (const dir of ["app", "components", "lib"]) {
    for (const file of sourceFiles(join(ROOT, dir))) {
      const source = readFileSync(file, "utf8");
      if (source.includes("dangerouslySetInnerHTML")) sinks.push(file);
      assert.equal(/\beval\s*\(/.test(source), false, `eval() in ${file}`);
      assert.equal(/new Function\s*\(/.test(source), false, `new Function in ${file}`);
      assert.equal(/\.innerHTML\s*=/.test(source), false, `innerHTML assignment in ${file}`);
    }
  }
  assert.deepEqual(sinks.map((file) => file.replace(ROOT, "")), ["components/JsonLd.tsx"]);
});

test("the JSON-LD block escapes '<' so a payload cannot close the script tag", () => {
  const source = readFileSync(join(ROOT, "components/JsonLd.tsx"), "utf8");
  assert.match(source, /replace\(\/<\/g, "\\\\u003c"\)/);
  assert.match(source, /type="application\/ld\+json"/);
});

test("apply-csp hashes each page's inline scripts and is idempotent", () => {
  const dir = mkdtempSync(join(tmpdir(), "csp-test-"));
  try {
    const inline = 'self.__next_f.push([1,"hello"])';
    writeFileSync(join(dir, "a.html"), `<html><head><title>a</title></head><body><script>${inline}</script></body></html>`);
    writeFileSync(join(dir, "b.html"), `<html><head><title>b</title></head><body><script src="/x.js"></script></body></html>`);

    const first = spawnSync(process.execPath, [join(ROOT, "scripts/apply-csp.mjs"), dir], { encoding: "utf8" });
    assert.equal(first.status, 0, first.stderr);

    const hash = `'sha256-${createHash("sha256").update(inline).digest("base64")}'`;
    const a = readFileSync(join(dir, "a.html"), "utf8");
    const b = readFileSync(join(dir, "b.html"), "utf8");
    assert.ok(a.includes(hash), "inline script hash missing");
    assert.ok(a.includes("object-src 'none'") && a.includes("base-uri 'self'"));
    assert.equal(/script-src[^;]*'unsafe-inline'/.test(a), false, "script-src must not allow unsafe-inline");
    assert.equal(b.includes(hash), false, "page without inline scripts should not carry the other page's hash");
    assert.equal(b.includes("Content-Security-Policy"), true);

    const second = spawnSync(process.execPath, [join(ROOT, "scripts/apply-csp.mjs"), dir], { encoding: "utf8" });
    assert.equal(second.status, 0, second.stderr);
    assert.equal((readFileSync(join(dir, "a.html"), "utf8").match(/Content-Security-Policy/g) ?? []).length, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

const builtIndex = join(ROOT, "out/index.html");

test("built pages carry a restrictive CSP and no inline event handlers", { skip: !existsSync(builtIndex) }, () => {
  const html = readFileSync(builtIndex, "utf8");
  assert.match(html, /<meta http-equiv="Content-Security-Policy"/);
  assert.equal(/script-src[^;]*'unsafe-inline'/.test(html), false);
  assert.ok(html.includes("object-src 'none'"));
  assert.ok(html.includes("base-uri 'self'"));
  assert.equal(/\son[a-z]+\s*=\s*"/i.test(html), false, "inline event handler attribute found");
  assert.equal(/href="javascript:/i.test(html), false, "javascript: URL found");
});
