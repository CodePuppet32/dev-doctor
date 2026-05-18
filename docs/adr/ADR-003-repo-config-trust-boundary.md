# ADR-003 Repo Config Trust Boundary

## Status

Accepted

## Context

`.devdoctor.yml` is committed by repositories and can contain repo-defined commands.

## Decision

Treat repo config as untrusted input. Prefer `argv` command definitions. Shell scripts require explicit `shell: true`. Repo-defined commands require consent.

## Consequences

Config parsing is strict. Fix planning separates previews from execution.
