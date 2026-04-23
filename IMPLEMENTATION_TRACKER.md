# Stack Replay Implementation Tracker

## Objective

Turn Stack Replay into a reproducibility toolkit that captures enough local environment context to share and diff failures.

## Current Phase

Phase 1: CLI capture and diff prototype

## Completed

- README and PRD defined
- Capture utility for OS, Node, shell, cwd, and selected environment data
- Snapshot diff utility
- CLI entry point created
- Test coverage added for capture shape and diff output

## Remaining

- Docker/devcontainer export
- Service and port discovery
- Secret classification rules
- Replay execution backend
- CI comparison mode
