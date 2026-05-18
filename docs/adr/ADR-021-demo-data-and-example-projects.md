# ADR-021 Demo Data and Example Projects

## Status

Accepted

## Context

The product loop should be demonstrable without depending on external networks or customer data.

## Decision

Add deterministic seed data and local example projects for Node/Docker Compose, FastAPI/uv, Django/Poetry, Flask/pip, and a mixed monorepo.

## Consequences

Local demos are repeatable. Example lockfiles are intentionally lightweight fixtures, not production dependency locks.
