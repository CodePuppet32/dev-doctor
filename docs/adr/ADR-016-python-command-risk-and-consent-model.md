# ADR-016: Python Command Risk And Consent Model

## Status

Accepted

## Context

Python setup often requires commands that create files, install dependencies, run project code, start services, or mutate databases. DevDoctor must preserve the local trust boundary and never allow SaaS-driven command execution.

## Decision

Python commands use the existing risk model:

- Read-only: version checks and file detection.
- Local write non-destructive: `.venv` creation when the target does not exist.
- Network or install consent: `uv sync`, `poetry install`, and pip install plans.
- Repo command consent: pytest, Ruff, Pyright, Django checks, and migration status commands.
- Service start consent: Docker Compose service starts through the existing Docker provider.
- Destructive typed confirmation or manual-only: deleting `.venv`, database resets, Docker volume deletion, migration rollback, and shell profile edits.

All Python fixers produce dry-run plans first and prefer structured `argv`.

## Consequences

`check` remains non-mutating. `setup` and `fix --dry-run` can explain what should happen without executing installs or repo commands. Future Python command support must choose an explicit risk and consent mode before registration.
