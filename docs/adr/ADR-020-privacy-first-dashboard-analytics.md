# ADR-020 Privacy-first Dashboard Analytics

## Status

Accepted

## Context

Setup-health analytics can drift into developer surveillance or secret collection if the boundary is unclear.

## Decision

The dashboard aggregates by organization and project. The ingestion API rejects forbidden evidence and token/DSN canaries. Developer identifiers remain disabled by default.

## Consequences

The MVP answers project onboarding-health questions while preserving local trust. Individual developer views require a future explicit privacy review.
