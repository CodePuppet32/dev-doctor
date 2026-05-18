# ADR-018 MVP CLI-to-dashboard Product Loop

## Status

Accepted

## Context

DevDoctor already had local providers, sanitized evidence classes, and a dashboard scaffold. Phase 4 needs a demoable path from local checks to team setup-health insights without making SaaS required.

## Decision

The CLI remains local-first. Upload is optional and sends sanitized check-run payloads to org/project-scoped API routes. The API persists runs and results, and the dashboard reads those persisted records.

## Consequences

Developers can share setup reports without uploading secrets. Upload failures do not block local work. Production auth remains future work, isolated behind development token flow.
