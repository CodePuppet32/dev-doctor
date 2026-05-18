# ADR-010: Pluggable Provider Architecture

## Status

Accepted

## Context

The initial scaffold focused on Node.js and Docker Compose. That is the MVP, but hardcoding those technologies into the core engine would make Python, Go, Dev Containers, databases, CI, migration tools, and test frameworks expensive to add later.

## Decision

DevDoctor will model technologies as providers. Providers detect project facts, contribute checks, contribute fixers, declare capabilities, and declare supported platforms. Node.js, package managers, Docker Compose, env files, PostgreSQL, Redis, and Git are built-in providers.

The runner resolves checks and fixers through the provider registry. The core result and fix-plan contracts remain stable.

## Consequences

The MVP stays focused on Node.js plus Docker Compose, but future ecosystems can be added without changing the core runner dispatch model. Provider APIs are internal for now and can evolve before third-party plugins are supported.
