# ADR-013: Sandboxed Plugin Roadmap

## Status

Accepted

## Context

Third-party plugins are useful long term, but arbitrary plugin execution would be too risky for a local developer machine. The current phase must not implement a marketplace or unsandboxed plugin execution.

## Decision

DevDoctor will reserve plugin concepts through capability declarations and rule-pack source metadata only. Third-party plugins are manual-only until a sandbox exists. Future plugin execution must require signed manifests, explicit capability grants, deterministic output schemas, no ambient filesystem access, and no direct shell execution.

## Consequences

The architecture can represent future plugins without creating a premature marketplace. Local safety remains the default, and plugin work can proceed later behind a clear sandbox requirement.
