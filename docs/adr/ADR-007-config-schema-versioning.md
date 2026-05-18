# ADR-007 Config Schema Versioning

## Status

Accepted

## Context

Repo configuration must remain reviewable and stable as checks evolve.

## Decision

Use `version: 1` for the initial schema. Unknown top-level fields fail except `x-*` extensions. Unknown check IDs fail.

## Consequences

Repos get early feedback on typos and unsupported features. Future breaking changes require an explicit version bump.
