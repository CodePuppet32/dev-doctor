# ADR-015: Python Environment And Package Manager Support

## Status

Accepted

## Context

Modern Python projects use several setup models: uv, Poetry, pip, pip-tools, Conda, virtualenvs, pyproject metadata, and monorepo workspaces. New developers need deterministic setup guidance, but DevDoctor must remain offline-capable during checks and avoid broad command execution.

## Decision

DevDoctor detects Python version sources, virtual environments, package managers, lockfiles, requirements files, and workspace signals using local files and PATH checks. uv, Poetry, pip, and pip-tools receive dependency sync plans. Conda, mamba, PDM, and Hatch are detection-only unless a future safe command plan is added.

Virtualenv creation is represented as `python -m venv .venv` or `uv venv .venv` and requires consent. DevDoctor prints activation guidance but does not activate shells.

## Consequences

Python setup guidance is useful without network access. Dependency installation remains explicit and consent-gated. The first implementation intentionally avoids importing project code or relying on installed Python tools in tests.
