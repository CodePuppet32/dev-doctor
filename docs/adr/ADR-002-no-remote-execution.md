# ADR-002 No Remote Execution

## Status

Accepted

## Context

Remote execution on developer machines creates unacceptable trust and abuse risk.

## Decision

DevDoctor will not build remote shell execution. The SaaS cannot push commands to local machines.

## Consequences

All local actions are initiated by the developer through the CLI. Future integrations may recommend actions but cannot execute them remotely.
