# ADR-022 Auth And Actor Model

## Status

Accepted

## Context

Phase 4 used isolated development auth and project-token placeholders. Beta needs scoped API authorization without full enterprise SSO.

## Decision

DevDoctor uses one AuthContext with `development`, `user`, `project_token`, and `service` actors. User access is checked through org memberships and roles. Project tokens carry org/project IDs and explicit scopes. Development auth is disabled unless `DEVDOCTOR_AUTH_MODE=development`.

## Consequences

Tenant-owned routes enforce org/project scope in the API. Full SSO, SCIM, and billing policy are deferred. Development auth remains useful locally but is not a production default.
