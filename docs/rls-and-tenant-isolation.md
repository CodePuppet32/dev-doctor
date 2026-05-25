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

Phase 9 adds runtime support for hosted non-owner app roles:

- `DATABASE_URL` is the app role.
- `DATABASE_URL_MIGRATE` is the migration/admin role.
- production/hosted startup rejects detectable owner/admin app URLs.
- Prisma tenant operations set `app.current_org_id` in transactions.
- auth lookups that cannot know the tenant yet use explicit service context.

Local and CI owner URLs can still exist for migration and test setup. Actual
hosted RLS confidence requires running the deployed API with the non-owner app
role and preserving application-layer authorization.

## Non-Owner Test Coverage

The Postgres integration lane creates a temporary non-owner role, grants normal
table privileges, sets `app.current_org_id`, and verifies:

- it can select only its org project rows
- it cannot see another org check runs
- it cannot read another org audit logs
- mismatched `org_id` inserts fail
- updates against another org project token affect zero rows

## Remaining Hardening

- Run hosted smoke against the real hosted non-owner app role.
- Wire production alerts for RLS/auth failures and cross-tenant guard failures.
- Consider `FORCE ROW LEVEL SECURITY` only after all migration/admin paths are
  isolated from app runtime.
