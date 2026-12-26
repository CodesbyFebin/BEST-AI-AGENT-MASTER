// Real integration test: requires an existing Docker daemon and cgroup v2.
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runIsolated } from "./lib/studio-isolation.mjs";
const dir = mkdtempSync(join(tmpdir(), "studio-isolation-"));
try {
  const job = join(dir, "job.json");
  const catalog = join(dir, "catalog.json");
  const executor = join(dir, "probe.mjs");
  writeFileSync(catalog, "{}");
  writeFileSync(job, "{}");
  writeFileSync(executor, `
    import assert from 'node:assert/strict';
    import fs from 'node:fs';
    import net from 'node:net';
    import { spawnSync } from 'node:child_process';
    assert.throws(() => fs.readFileSync('/etc/passwd'), { code: "ERR_ACCESS_DENIED" });
    assert.throws(() => fs.writeFileSync('/job.json', 'tampered'), { code: "ERR_ACCESS_DENIED" });
    assert.throws(() => spawnSync('true'), { code: "ERR_ACCESS_DENIED" });
    assert.equal(fs.readFileSync('/sys/fs/cgroup/memory.max', 'utf8').trim(), String(256 * 1024 * 1024));
    assert.equal(fs.readFileSync('/sys/fs/cgroup/memory.swap.max', 'utf8').trim(), '0');
    assert.equal(fs.readFileSync('/sys/fs/cgroup/pids.max', 'utf8').trim(), '32');
    const [quota, period] = fs.readFileSync('/sys/fs/cgroup/cpu.max', 'utf8').trim().split(' ').map(Number);
    assert.equal(quota / period, 0.5);
    const socket = net.connect({ host: '192.0.2.1', port: 80 });
    const error = await new Promise((resolve, reject) => {
      socket.on('error', resolve); socket.on('connect', () => reject(new Error('network available')));
      setTimeout(() => reject(new Error('network probe timed out')), 3000).unref();
    });
    assert.ok(['ENETUNREACH', 'EHOSTUNREACH'].includes(error.code), error.code);
    console.log('container capability probe passed');
  `);
  const config = { image: process.env.STUDIO_IMAGE_ID, executor, job, catalog, timeoutMs: 15000, memoryLimitMb: 128 };
  const { run } = runIsolated(config);
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /container capability probe passed/);
  // Resolve a real workflow through the exact production wrapper.
  writeFileSync(job, JSON.stringify({ workflow: JSON.parse(readFileSync("data/studio-workflow-sample.json", "utf8")), catalogPath: "/catalog.json" }));
  writeFileSync(catalog, readFileSync("out/catalog.json"));
  const actual = runIsolated({ ...config, executor: new URL("./lib/studio-exec.mjs", import.meta.url).pathname });
  assert.equal(actual.run.status, 0, actual.run.stderr);
  assert.equal(JSON.parse(actual.run.stdout).ok, true);
  console.log("isolated workflow resolved; Docker cgroup v2 limits requested");
} finally { rmSync(dir, { recursive: true, force: true }); }
