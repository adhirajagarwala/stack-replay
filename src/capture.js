import os from "node:os";

export function createSnapshot({ cwd = process.cwd(), env = process.env } = {}) {
  const allowedEnvKeys = ["NODE_ENV", "SHELL", "TERM", "CI"];
  const envSummary = Object.fromEntries(
    allowedEnvKeys.filter((key) => env[key]).map((key) => [key, env[key]])
  );

  return {
    capturedAt: new Date().toISOString(),
    cwd,
    platform: os.platform(),
    release: os.release(),
    arch: os.arch(),
    nodeVersion: process.version,
    hostname: os.hostname(),
    cpuCount: os.cpus().length,
    envSummary
  };
}
