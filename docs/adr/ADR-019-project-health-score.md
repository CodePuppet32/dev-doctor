# ADR-019 Project Health Score

## Status

Accepted

## Context

Teams need a simple signal for onboarding pain without an analytics warehouse.

## Decision

Project health is a deterministic 0-100 score from recent runs. Failed/error checks apply severity-weighted penalties: critical and error failures hurt more than warnings. No runs produce "Not enough data."

## Consequences

The score is explainable and testable. It is not a full reliability metric and should be refined after real usage data accumulates.
