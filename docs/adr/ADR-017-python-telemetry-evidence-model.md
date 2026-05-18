# ADR-017: Python Telemetry Evidence Model

## Status

Accepted

## Context

Python project metadata can expose private dependency names, internal package indexes, env values, DSNs, tokens, usernames, and local paths. DevDoctor needs enough evidence to explain checks while preserving data minimization.

## Decision

Python providers emit structured evidence with sensitivity labels. Providers prefer booleans, counts, enums, and safe version strings. Dependency names are not uploaded by default; counts and group counts are preferred. Env values, raw command output, DSNs, private tokens, unredacted home paths, `secret_value`, and `blocked` evidence are forbidden.

The API rejects forbidden sensitivity classes and rejects values that look like DSNs or private tokens even when mislabeled.

## Consequences

The dashboard and API can show Python setup health without collecting secrets or raw command output. Tests include canary-secret coverage to prevent accidental leakage.
