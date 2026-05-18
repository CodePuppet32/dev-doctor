# ADR-006 Multi-Tenant RLS Strategy

## Status

Accepted

## Context

The SaaS stores organization-owned setup health data and must prevent tenant data leaks.

## Decision

Every tenant-owned table includes `org_id`. Application services enforce org-scoped routes and PostgreSQL RLS will enforce `org_id = current_setting('app.current_org_id')::uuid`.

## Consequences

Schema, indexes, and service helpers are designed around org scope from the first migration.
