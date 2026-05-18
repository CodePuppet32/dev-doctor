# ADR-004 Fixer Risk Classification

## Status

Accepted

## Context

Binary safe/unsafe labels are too coarse for developer trust.

## Decision

Every fixer has a risk classification, dry-run preview, and execution policy. Destructive actions require typed confirmation and are not part of the MVP.

## Consequences

The CLI can safely add more fixers without weakening consent rules.
