# Stack Replay

> Capture your dev environment at the moment a bug happens. Share it. Reproduce it anywhere.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Rust](https://img.shields.io/badge/Rust-1.78+-orange)](https://rustup.rs)
[![Platforms](https://img.shields.io/badge/platforms-macOS%20%7C%20Linux%20%7C%20Windows-lightgrey)](#supported-runtimes)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

Stack Replay captures the full environment fingerprint behind a failing issue — runtime versions, package locks, running services, env var shapes, and recent logs — and bundles it into a shareable, sanitized replay package that recreates the exact conditions on another machine.

No more "works on my machine."

---

## The Problem

A huge amount of engineering time disappears into environment-mismatch debugging: different Node versions, missing system packages, invisible env vars, service version skew, undocumented local setup steps. Traditional bug reports never capture enough context to make failures truly reproducible.

Stack Replay makes the environment itself the artifact.

---

## Features

- **`stack-replay capture`** — snapshots toolchain versions, package lock state, running services, bound ports, env var names (not values), and recent terminal output
- **Replay bundles** — machine-readable manifests that recreate the environment in Docker or devcontainers
- **`stack-replay diff`** — compares two captures and highlights meaningful divergence
- **`stack-replay replay`** — spins up the captured environment locally or in CI
- **Secret sanitization** — env var values are never stored; only key names and shape are recorded
- **VS Code extension** — one-click capture from the editor without switching to terminal
- **CI verifier** — compare local environment assumptions against your CI runtime before pushing

---

## Supported Runtimes

| Runtime | Capture Support | Replay Support |
|---|---|---|
| Node.js (npm, yarn, pnpm) | ✅ | ✅ Docker |
| Python (pip, poetry, uv) | ✅ | ✅ Docker |
| Go | ✅ | ✅ Docker |
| Rust | ✅ | 🔜 planned |
| Java / JVM | 🔜 planned | 🔜 planned |
| Docker Compose services | ✅ | ✅ |
| Local databases (Postgres, MySQL, Redis) | ✅ detected | ⚠️ schema not migrated |

---

## Prerequisites

- Rust 1.78+ (`rustup` recommended)
- Docker 24+ (required for `replay` command)
- macOS, Linux, or Windows (WSL2 recommended on Windows)

---

## Installation

```bash
# Via Cargo
cargo install stack-replay

# Via Homebrew (macOS / Linux)
brew install stack-replay/tap/stack-replay

# From source
git clone https://github.com/your-org/stack-replay.git
cd stack-replay
cargo build --release
# Binary at: ./target/release/stack-replay
```

---

## Quick Start

```bash
# In the root of a failing project
stack-replay capture

# Output:
# ✔  Detected: Node.js 20.11.0 (npm 10.2.4)
# ✔  Package lock: package-lock.json (1,847 packages)
# ✔  Services: postgres@5432, redis@6379
# ✔  Env vars detected: 14 keys (values redacted)
# ✔  Recent logs: captured last 200 lines
# ✔  Sanitization: 0 potential secrets found
# 
# Bundle written to: ./stack-replay-2026-04-20T10-45-00.tar.gz
# Share this file or run: stack-replay replay ./stack-replay-2026-04-20T10-45-00.tar.gz

# Replay on another machine
stack-replay replay ./stack-replay-2026-04-20T10-45-00.tar.gz

# Compare two captures
stack-replay diff ./capture-local.tar.gz ./capture-ci.tar.gz
```

---

## What a Replay Bundle Contains

```
stack-replay-2026-04-20T10-45-00/
  replay.yaml              # Machine-readable manifest (versions, services, boot sequence)
  system.json              # OS, architecture, kernel, shell, PATH
  services.json            # Detected running services and ports
  packages/
    package-lock.json      # Exact dependency tree (copied)
  logs/
    terminal-recent.txt    # Last 200 lines of shell output
  sanitization-report.md   # What was redacted and why
```

### Example `replay.yaml`

```yaml
schema_version: "1"
captured_at: "2026-04-20T10:45:00Z"
project_type: nodejs

runtimes:
  node: "20.11.0"
  npm: "10.2.4"

services:
  - name: postgres
    port: 5432
    image: "postgres:16"
  - name: redis
    port: 6379
    image: "redis:7"

env_vars:
  present: [DATABASE_URL, REDIS_URL, PORT, NODE_ENV, API_KEY]
  # Values are never stored

boot_sequence:
  - npm install
  - npm run db:migrate
  - npm run dev

capture_confidence: 0.94    # 1.0 = all dependencies accounted for
```

---

## Repository Structure

```
src/
  capture/          # Capture pipeline: detect, inspect, sanitize, emit
  replay/           # Replay pipeline: parse manifest, resolve backend, reconstruct
  diff/             # Environment comparison and change explanation
  sanitize/         # Secret detection and redaction rules
  backends/
    docker.rs       # Docker/devcontainer replay backend
    nix.rs          # Nix flake backend (experimental)
vscode-extension/   # TypeScript VS Code extension
docs/               # CLI reference and integration guides
```

---

## MVP Scope

- CLI capture for Node.js, Python, and Docker Compose projects
- Replay bundle generator with signed manifest
- `diff` command with human-readable output
- Secret sanitization with deny-by-default rules

## Roadmap

- [ ] Go and Rust capture support
- [ ] VS Code extension (one-click capture)
- [ ] CI integration: compare local vs CI environment before push
- [ ] Hosted replay archive browser for teams
- [ ] Nix flake replay backend

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). New runtime capture adapters are the highest-priority contribution area.

## License

[MIT](LICENSE)

## Local Prototype

This folder now includes a repo-ready CLI starter:

```bash
npm test
node src/cli.js capture replays/latest.json
```

Implemented pieces:

- `src/capture.js`: environment snapshot creation
- `src/diff.js`: snapshot comparison
- `src/cli.js`: capture/diff commands
