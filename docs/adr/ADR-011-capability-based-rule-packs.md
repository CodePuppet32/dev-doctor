# ADR-011: Capability-Based Rule Packs

## Status

Accepted

## Context

Built-in checks are trusted because they ship with the CLI, but future org-defined and third-party bundles need explicit policy boundaries. DevDoctor must be able to explain what a provider or rule pack can do before any action is planned.

## Decision

Rule packs declare providers, checks, fixers, capabilities, supported platforms, source, publisher, version, and signature metadata. Manifest validation rejects unknown capabilities, providers, checks, fixers, missing versions, missing publishers, and missing platform declarations.

## Consequences

Org policy can later enable or disable capabilities without redesigning provider APIs. Signature verification is deferred, but the manifest shape already reserves the required fields.
