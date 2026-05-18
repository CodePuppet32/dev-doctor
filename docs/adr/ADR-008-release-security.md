# ADR-008 Release Security

## Status

Accepted

## Context

The CLI will run on developer machines and must be distributed safely.

## Decision

Before public release, publish signed binaries, checksums, SBOMs, and provenance. Release credentials must be isolated from normal development credentials.

## Consequences

Release automation is deferred from the scaffold but documented as a blocking production requirement.
