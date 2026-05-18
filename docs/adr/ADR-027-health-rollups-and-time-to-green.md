# ADR-027 Health Rollups And Time To Green

## Status

Accepted

## Context

Phase 5 needs trustworthy dashboard metrics but should not introduce a heavy analytics system. Time-to-green was previously a future metric.

## Decision

Keep project health, top failures, and stack tags as deterministic read-through calculations for beta. Define time-to-green as elapsed time between the first failed check run and the next passing check run for the same org, project, profile, branch, and machine/user hash if available, within a bounded window. If no machine/user hash exists, only project/profile/branch-level approximate time-to-green may be computed and must be labeled approximate.

## Consequences

Metrics remain simple, deterministic, and easy to verify in Postgres integration tests. The dashboard shows "Not enough data" instead of fake time-to-green values. Worker rollups can be added later when data volume justifies them.
