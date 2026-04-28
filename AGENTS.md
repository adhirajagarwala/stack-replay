# AGENTS.md

## Git Identity — Non-Negotiable

Every commit and push in this repo must be authored as:
  Name:  Adhiraj Agarwala
  Email: adhirajagarwala2007@gmail.com

Before the first commit in any session, run:
  git config user.name "Adhiraj Agarwala"
  git config user.email "adhirajagarwala2007@gmail.com"

Rules:
- Never commit unless git config user.name is exactly Adhiraj Agarwala.
- Never commit unless git config user.email is exactly adhirajagarwala2007@gmail.com.
- Never add Co-Authored-By lines.
- Never add Signed-off-by lines.
- Never add AI/tool/assistant contributor metadata.
- The commit author must be always and only Adhiraj Agarwala.

## Project

This repository is Stack Replay: a reproducibility toolkit that captures local
environment context — OS, Node, shell, cwd, environment variables — so failures
can be shared and diffed across machines.

## Core Rules

1. Never capture or store secrets or credentials in snapshots.
2. Label synthetic or mock environment data clearly.
3. Every feature must have tests.
4. Keep the CLI dependency-light.
