# ADR-026 Dashboard Filter Query Model

## Status

Accepted

## Context

Phase 4 dashboard filters were display-only. Beta users need shareable filtered views backed by API filters.

## Decision

Use URL query params for runs and pass the same params to API list/metric endpoints. Supported beta filters include provider, status, severity, run type, profile, branch, date range, limit, and sort.

## Consequences

Filtered dashboard URLs are shareable and testable. The first implementation stays simple and read-through; richer saved views can be added later without changing the API contract.
