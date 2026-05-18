# ADR-001 Local-First Architecture

## Status

Accepted

## Context

Developers need useful setup checks without internet, login, or SaaS availability.

## Decision

The CLI owns local checks, local reports, fix planning, and safe/confirmed fixes. The SaaS layer is optional and limited to aggregation, integrations, policies, billing placeholders, and analytics.

## Consequences

The CLI must carry enough logic to work offline. SaaS outages must not block local setup.
