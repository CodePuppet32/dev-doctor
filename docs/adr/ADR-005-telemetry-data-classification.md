# ADR-005 Telemetry Data Classification

## Status

Accepted

## Context

Redaction alone is insufficient because upload eligibility must be explicit.

## Decision

Every uploadable field must have a sensitivity classification. Secret values, blocked fields, and raw output are rejected or disabled by default.

## Consequences

API ingestion rejects forbidden evidence classes. Dashboard data defaults to aggregate views.
