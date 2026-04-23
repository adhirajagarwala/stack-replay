# PRD: Stack Replay

**Status:** Draft  
**Last Updated:** 2026-04-20  
**Estimated MVP:** 6 weeks, 1 engineer

---

## Product Summary

Stack Replay is a reproducibility CLI for software teams. It captures enough machine state, dependency context, and service configuration to recreate a failing environment on a different machine or in CI — and it ships as a single binary with no daemon, no cloud dependency, and no mandatory account.

---

## Problem Statement

Engineering teams routinely lose hours to environment-mismatch bugs:

- Local dependency versions drift from CI
- System packages are missing or differ in minor versions
- Environment variables are undocumented or missing on other machines
- Service versions (Postgres, Redis) differ between local and staging
- Container configurations contain undocumented assumptions
- Bug reports from contributors describe symptoms but not the environment that produced them

Traditional bug reports don't capture this context. Stack Replay makes the environment itself the artifact.

---

## Goals

| Goal | Target | Measurement |
|---|---|---|
| Reduce time-to-reproduction | 70% reduction from baseline | Median minutes: bug reported → reproduced |
| Reliable secret exclusion | Zero credential leaks in any bundle | Automated test suite on capture output |
| Cross-machine replay success rate | > 85% on supported runtimes | Replay CI matrix across OS combinations |
| Bundle generation speed | < 30 seconds for any supported project | Benchmark on 500-package Node.js project |
| Contributor adoption | Usage without documentation | Cold-start test: engineer with no context can install + capture in < 5 minutes |

---

## Non-Goals

- Bit-for-bit full machine snapshots (not a VM or container image builder)
- Replacing general-purpose package managers or lock files
- Capturing database row data or application state
- Becoming a general debugging or observability platform

---

## Target Users

- Full-stack developers debugging environment-specific failures
- DX and platform engineering teams managing developer setup
- Open-source maintainers handling hard-to-reproduce bug reports
- QA engineers reproducing failures reported from developer machines

---

## User Personas

### Alex — Developer Stuck on Local Bug
Hitting a mysterious failure that only happens on his machine. Needs to hand it off before EOD without losing the reproduction context. Currently writes a wall-of-text Slack message describing his environment.

### Priya — OSS Maintainer Handling Bug Reports
Gets two issues per week saying "it crashes on my setup." Has no idea what Node version, what OS, what local services are running. Needs a standardized artifact she can request from reporters.

### Kai — Platform Engineer
Runs a pre-push CI check to verify developer environments match CI assumptions before a broken build wastes 15 minutes of pipeline time.

---

## Core Use Cases

### Use Case 1: Local Capture and Team Handoff

**Trigger:** Developer runs `stack-replay capture` in a project directory.

**Flow:**
1. CLI detects project type from manifest files (`package.json`, `pyproject.toml`, `go.mod`).
2. Reads runtime versions (node, python, go, etc.) from PATH.
3. Reads package lock state (copies lock file into bundle).
4. Detects running local services (checks common ports: 5432, 3306, 6379, etc.) and identifies process names.
5. Reads `process.env` key names from `.env` files (never values).
6. Runs sanitization pass: scans file contents for token-like strings and redacts them.
7. Collects last 200 lines of terminal output from shell history or piped stdin.
8. Emits signed `replay.yaml` manifest + archive to `./stack-replay-<timestamp>.tar.gz`.
9. Prints capture confidence score and any warnings about what could not be captured.

**Acceptance Criteria:**
- Bundle must be produced within 30 seconds on a project with 1,000 npm packages.
- Capture confidence score must be printed at completion (0.0–1.0 based on what was fully vs. partially captured).
- Env var values must never appear in the bundle. Keys and shapes (e.g., `DATABASE_URL=<redacted>`) are acceptable.
- If any token-pattern string is found in captured files, it must be redacted and noted in `sanitization-report.md`.
- The bundle must be extractable and parseable by `stack-replay replay` without modification.

---

### Use Case 2: Environment Replay

**Trigger:** Developer runs `stack-replay replay ./stack-replay-2026-04-20.tar.gz`.

**Flow:**
1. CLI extracts and parses `replay.yaml`.
2. Checks replay backend availability (Docker required).
3. Resolves missing env vars: lists required key names, prompts user for values or reads from local `.env`.
4. Generates a `Dockerfile` or `devcontainer.json` from the manifest.
5. Builds and starts the container with the captured runtime and service graph.
6. Runs the captured boot sequence (`npm install`, `npm run db:migrate`, etc.).
7. Prints success report or diff explaining what could not be exactly recreated.

**Acceptance Criteria:**
- Replay must succeed on a clean machine (no pre-existing project) using only the bundle + user-supplied env var values.
- Generated `Dockerfile` must use pinned base image tags matching captured runtime versions, not `latest`.
- If a service in `services.json` has no matching Docker image, replay must warn and skip rather than fail hard.
- User must be prompted for each missing required env var; replay must not proceed until all required vars are supplied.
- Replay must print a `replay-report.md` summarizing what matched exactly, what was approximated, and what was skipped.

---

### Use Case 3: Environment Diff

**Trigger:** Developer runs `stack-replay diff ./capture-local.tar.gz ./capture-ci.tar.gz`.

**Flow:**
1. Both manifests parsed.
2. Runtime versions compared field by field.
3. Package lock dependency trees diffed (using npm/pip lock file comparison).
4. Services diffed by name, port, and detected version.
5. Env var key lists compared (set difference only — no values).
6. Output: human-readable diff grouped by category, with severity flags (breaking vs. informational).

**Acceptance Criteria:**
- Diff must complete within 10 seconds even for a 2,000-package npm project.
- Output must be machine-readable (JSON via `--output json` flag) as well as human-readable.
- Version mismatches that are known to cause behavior changes (e.g., Node.js 18 vs 20) must be flagged as HIGH severity.
- Diff must work across OS combinations (macOS capture vs. Linux CI capture) without errors.

---

### Use Case 4: CI Environment Verification

**Trigger:** CI step runs `stack-replay verify --against ./team-standard.yaml`.

**Flow:**
1. CLI captures current environment (same as capture pipeline).
2. Compares against a stored "standard" manifest committed to the repo.
3. Outputs pass/fail with specific mismatches.
4. Non-zero exit code on any HIGH-severity mismatch (blocks pipeline).

**Acceptance Criteria:**
- Exit code must be 0 on exact match or informational-only diff.
- Exit code must be non-zero on any HIGH or CRITICAL severity mismatch.
- Standard manifest format must be identical to the output of `stack-replay capture --manifest-only`.
- CI usage must require no network access after binary installation.

---

## CLI Interface

```
stack-replay capture [options]
  --output <path>         Bundle output path (default: ./stack-replay-<timestamp>.tar.gz)
  --manifest-only         Emit only replay.yaml, no archive
  --no-logs               Skip terminal log collection
  --sanitize-extra <regex> Additional patterns to redact

stack-replay replay <bundle-path> [options]
  --env-file <path>       Source env vars from file
  --backend docker|nix    Replay backend (default: docker)
  --dry-run               Print Dockerfile/devcontainer without building

stack-replay diff <bundle-a> <bundle-b> [options]
  --output json|text      Output format (default: text)
  --severity high|all     Filter by severity (default: all)

stack-replay verify [options]
  --against <manifest>    Path to standard manifest to verify against
  --fail-on high|any      Minimum severity that causes non-zero exit (default: high)
```

---

## Bundle Contents

```
stack-replay-<timestamp>/
  replay.yaml              # Core manifest — runtimes, services, env keys, boot sequence
  system.json              # OS, arch, kernel, shell, PATH entries
  services.json            # Detected running services: name, port, process, image hint
  packages/
    package-lock.json      # Copied lock file (Node.js projects)
    requirements.txt       # or poetry.lock, go.sum, Cargo.lock
  logs/
    terminal-recent.txt    # Last 200 lines of shell output (if available)
  sanitization-report.md   # What was redacted, how many patterns matched
```

### `replay.yaml` Schema

```yaml
schema_version: "1"
captured_at: "2026-04-20T10:45:00Z"
platform:
  os: darwin
  arch: arm64
  kernel: "23.4.0"
project_type: nodejs       # nodejs | python | go | rust | docker-compose

runtimes:
  node: "20.11.0"
  npm: "10.2.4"
  python: null

services:
  - name: postgres
    port: 5432
    docker_image: "postgres:16"
    confidence: 0.9
  - name: redis
    port: 6379
    docker_image: "redis:7"
    confidence: 0.95

env_vars:
  present: [DATABASE_URL, REDIS_URL, PORT, NODE_ENV, API_KEY]
  required_for_replay: [DATABASE_URL, REDIS_URL]

boot_sequence:
  - npm install
  - npm run db:migrate
  - npm run dev

capture_confidence: 0.94
warnings:
  - "Python runtime not detected; skipping Python dependency capture"
```

---

## Data Artifacts (no server-side storage for MVP)

All data is local. No network calls during capture or replay in MVP. Bundles are files on disk.

For a future team feature:
- `bundles` table (id, team_id, project_name, captured_at, path, confidence)
- `team_standards` table (id, team_id, manifest_yaml, created_at)

---

## Secret Sanitization Rules

Sanitization runs before any file is written to the bundle. Default redaction patterns:

| Pattern Name | Regex (simplified) | Action |
|---|---|---|
| AWS access key | `AKIA[0-9A-Z]{16}` | Redact + warn |
| Generic API key | `[A-Za-z0-9_-]{32,64}` in value context | Redact (low confidence, flag for review) |
| GitHub token | `gh[pousr]_[A-Za-z0-9]{36}` | Redact + warn |
| Private key header | `-----BEGIN.*PRIVATE KEY-----` | Redact + hard block |
| JWT | `eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+` | Redact + warn |

Env var values are never captured regardless of content.

---

## Success Metrics

| Metric | Baseline | Target | Measurement |
|---|---|---|---|
| Secret leaks in bundles | — | 0 | Automated test suite scans all bundle outputs |
| Replay success rate | — | > 85% | CI matrix: 3 OS × 3 runtime combinations |
| Capture time | — | < 30s | Benchmark on 1,000-package Node.js project |
| Cold-start usability | — | Install + capture < 5 min | Usability test with unfamiliar engineer |
| Diff accuracy | — | 100% version mismatches caught | Synthetic diff test suite |

---

## Risks and Mitigations

| Risk | Severity | Mitigation |
|---|---|---|
| Secret leakage in bundle | Critical | Deny-by-default sanitizer; automated test corpus of known patterns |
| Hidden machine dependencies not captured | High | Explicit confidence score; warnings list what was not captured |
| Docker not available on target machine | Medium | `--backend` flag; clear error message with install link |
| Replay fidelity varies by OS | Medium | Capability matrix per backend in docs; warn when replaying cross-platform |
| False-positive secret detection redacts non-sensitive content | Low | User can add `--sanitize-except` exceptions; review report always generated |

---

## Third-Party Dependencies

| Dependency | Purpose | Notes |
|---|---|---|
| Rust standard library | Core CLI | No runtime required on target machine after build |
| `serde` + `serde_yaml` | YAML serialization | Pure Rust, no runtime dep |
| `bollard` | Docker API client (for replay) | Required only for replay, not capture |
| `sha2`, `hmac` | Manifest signing | Pure Rust |
| TypeScript + VS Code API | VS Code extension | Separate package, optional |

No network calls required for core capture or diff functionality. Replay calls Docker daemon locally.

---

## Sprint Breakdown (6 weeks, 1 engineer)

**Sprint 1 (Weeks 1–2):** Capture Core
- Project type detection (Node.js, Python, Docker Compose)
- Runtime version collection
- Lock file copy
- Service detection (port scan + process match)
- `replay.yaml` emit

**Sprint 2 (Weeks 3–4):** Sanitization + Diff
- Secret sanitization rules and test harness
- `sanitization-report.md` generation
- `stack-replay diff` command with text output
- Bundle archive (tar.gz) creation and extraction

**Sprint 3 (Weeks 5–6):** Replay + Polish
- `stack-replay replay` with Docker backend
- Dockerfile generation from manifest
- `stack-replay verify` with exit code contract
- CLI help, error messages, install docs
- Replay test matrix (macOS + Linux, Node.js + Python)

---

## Testing Requirements

- **Unit:** Sanitization pattern matching on corpus of 50+ known secret formats; project type detection on sample manifests
- **Integration:** Full capture → bundle → replay round-trip on Node.js and Python projects
- **Security:** Automated test that runs capture on a project with known credentials and verifies zero credential content in output bundle
- **Cross-platform:** Replay success on macOS (arm64), Ubuntu 22.04, and Windows WSL2
- **CLI contract:** `stack-replay verify` exit code tested with matching and mismatching manifests
- **Performance:** Capture time benchmarked on 1,000-package and 5,000-package projects

---

## Open-Source Strategy

- Single-binary CLI under MIT license — distributable via Cargo, Homebrew, and direct download
- VS Code extension as a separate package in the same repo
- Future hosted tier: team replay archive browser and shared environment standards
