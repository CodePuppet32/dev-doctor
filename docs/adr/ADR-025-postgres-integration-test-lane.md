# ADR-025 Postgres Integration Test Lane

## Status

Accepted

## Context

Unit tests use an in-memory store to stay fast, but beta needs confidence that Prisma/Postgres persistence behaves like memory tests.

## Decision

Add an opt-in Postgres lane gated by `RUN_POSTGRES_TESTS=1` and `DATABASE_URL`. Normal `pnpm test` excludes integration tests. The Postgres lane uses existing Docker Compose infrastructure and cleans up test org data.

## Consequences

Everyday tests remain fast and Docker-free. Release/beta validation can exercise real migrations, token auth, upload idempotency, metrics, forbidden evidence, revocation, and cross-org rejection.
