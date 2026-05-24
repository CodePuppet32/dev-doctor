# RLS And Tenant Isolation

Phase 8 adds concrete PostgreSQL row-level security policies for tenant-owned
tables and a non-owner database integration test. Application-layer
authorization remains required; RLS complements it and is not treated as a
replacement.

## Implemented Policy Shape

Migration `0006_phase8_tenant_rls` creates:

- `app.current_org_id()`
- `app.is_service_context()`
- `app.tenant_matches(row_org_id)`
- RLS policies for tenant-owned tables with `org_id`

Tenant tables include organizations, memberships, projects, project tokens,
check runs, check results, project configs, stack tags, provider/rule-pack org
settings, GitHub/Slack installation rows, device codes with nullable org scope,
and audit logs.

The policy uses:

```sql
SELECT set_config('app.current_org_id', '<org uuid>', true);
```

inside a transaction for non-owner roles.

## Current Production Posture

The existing Prisma application role remains the table owner in the local and CI
setup, so PostgreSQL owner bypass still applies. Phase 8 therefore proves the
policies with a non-owner test role but does not claim that owner-bypass is
removed. Hosted deployments that want RLS enforcement should introduce a
non-owner app role after the auth and service-job paths are reviewed.

## Non-Owner Test Coverage

The Postgres integration lane creates a temporary non-owner role, grants normal
table privileges, sets `app.current_org_id`, and verifies:

- it can select only its org project rows
- it cannot see another org check runs
- it cannot read another org audit logs
- mismatched `org_id` inserts fail
- updates against another org project token affect zero rows

## Phase 9 Hardening

- Use a non-owner application DB role in hosted beta.
- Wrap Prisma request handling in an explicit tenant-context transaction helper.
- Split auth lookup/service jobs that legitimately need cross-tenant access into
  audited service-context paths.
- Consider `FORCE ROW LEVEL SECURITY` only after the app role migration is
  complete and auth bootstrap flows are proven.
