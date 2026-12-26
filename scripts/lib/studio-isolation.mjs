import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";

const DOCKER = "/usr/bin/docker";
export function runIsolated({ image, executor, job, catalog, timeoutMs, memoryLimitMb }) {
  // An operator must explicitly pin an already installed, trusted image ID.
  if (!/^sha256:[a-f0-9]{64}$/.test(image ?? "")) throw new Error("production requires STUDIO_IMAGE_ID (trusted local image ID)");
  if (process.platform !== "linux") throw new Error("production requires Linux Docker isolation");
  const name = "studio-" + randomUUID();
  const totalMemoryMb = memoryLimitMb + 128;
  const args = [
    "run", "--pull=never", "--rm", "--name", name, "--network=none",
    "--read-only", "--cgroupns=private", "--ipc=none", "--cap-drop=ALL", "--security-opt=no-new-privileges",
    "--user=65534:65534", "--memory=" + totalMemoryMb + "m", "--memory-swap=" + totalMemoryMb + "m",
    "--cpus=0.5", "--pids-limit=32", "--ulimit=nofile=64:64", "--ulimit=core=0:0",
    "--log-driver=none", "--entrypoint=node",
    ...[[executor, "/executor.mjs"], [job, "/job.json"], [catalog, "/catalog.json"]].flatMap(([src, dst]) =>
      ["--mount", "type=bind,src=" + resolve(src) + ",dst=" + dst + ",readonly"]),
    image, "--max-old-space-size=" + memoryLimitMb, "--permission",
    "--allow-fs-read=/executor.mjs", "--allow-fs-read=/job.json", "--allow-fs-read=/catalog.json",
    "--allow-fs-read=/sys/fs/cgroup/memory.max", "--allow-fs-read=/sys/fs/cgroup/memory.swap.max",
    "--allow-fs-read=/sys/fs/cgroup/cpu.max", "--allow-fs-read=/sys/fs/cgroup/pids.max",
    "/executor.mjs", "/job.json"
  ];
  // Do not forward signing secrets, DOCKER_HOST, NODE_OPTIONS, or proxy credentials.
  const options = { encoding: "utf8", maxBuffer: 512000, timeout: timeoutMs, killSignal: "SIGKILL", env: { PATH: "/usr/bin:/bin" } };
  const info = spawnSync(DOCKER, ["info", "--format", "{{.CgroupVersion}} {{.CgroupDriver}} {{.MemoryLimit}} {{.PidsLimit}} {{.CPUCfsQuota}} {{.SwapLimit}}"], { ...options, timeout: 10000 });
  if (info.status !== 0 || !/^2 (systemd|cgroupfs) true true true true\s*$/.test(info.stdout ?? "")) {
    throw new Error("production requires Docker cgroup v2 with memory, swap, CPU and PID controllers");
  }
  let run;
  try {
    run = spawnSync(DOCKER, args, options);
  } finally {
    // A killed CLI does not necessarily kill the container. Always attempt cleanup.
    const cleanup = spawnSync(DOCKER, ["rm", "-f", name], { ...options, timeout: 10000 });
    if (cleanup.status !== 0 && !/No such container/i.test(cleanup.stderr ?? "")) throw new Error("sandbox cleanup could not be confirmed");
  }
  return { run, limits: { isolation: "docker-cgroup-v2", totalMemoryMb, cpuQuota: 0.5, pidsLimit: 32, image } };
}
