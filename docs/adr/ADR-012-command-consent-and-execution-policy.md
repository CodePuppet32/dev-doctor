# ADR-012: Command Consent And Execution Policy

## Status

Accepted

## Context

`.devdoctor.yml` is a trust boundary. Repo-defined commands can be useful for setup, but executing them without explicit approval would violate the local-first and no-remote-execution principles.

## Decision

Commands carry source, risk, consent, argv or explicit shell script, cwd, env, timeout, and network metadata. Consent is stored locally by repo identity, command hash, risk, and source. Built-in read-only commands may run automatically. Repo commands require first-run consent at minimum. Shell commands require explicit consent. Destructive actions require typed confirmation.

## Consequences

Existing dry-run behavior remains compatible, while command execution has a policy model that can support org rules later. SaaS-supplied commands remain disabled.
