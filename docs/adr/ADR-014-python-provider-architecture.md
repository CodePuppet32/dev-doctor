# ADR-014: Python Provider Architecture

## Status

Accepted

## Context

DevDoctor needs first-class Python onboarding without hardcoding Python into the core engine or creating a second provider system. Phase 2 already established provider, check, fixer, capability, rule-pack, consent, and evidence contracts.

## Decision

Python support is implemented as built-in providers under the existing registry:

- `python_runtime`
- `python_environment`
- `python_package_manager`
- `pyproject`
- `python_quality`
- `python_framework`
- `python_migrations`
- `python_workspace`

These providers are referenced by built-in rule packs: `devdoctor.python`, `devdoctor.python.quality`, and `devdoctor.python.web`.

## Consequences

The runner remains language-agnostic. Python checks and fixers can be filtered by provider, category, profile, and rule-pack metadata. Adding Go, Dev Containers, or more Python tools should follow the same provider lifecycle instead of extending the core runner.
