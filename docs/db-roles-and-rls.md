# DB Roles And RLS

Phase 9 separates migration privileges from normal app traffic so PostgreSQL
RLS complements API authorization in hosted beta.

## Required URLs

| Env var                | Used by                | Privilege                                                 |
| ---------------------- | ---------------------- | --------------------------------------------------------- |
| `DATABASE_URL_MIGRATE` | release/migration step | migration/admin role that can run `prisma migrate deploy` |
| `DATABASE_URL`         | API runtime            | non-owner app role with table DML grants only             |

The API refuses production/hosted startup when `DATABASE_URL` is detectably an
owner/admin role, or when it matches the migration role. If the owner role name
is provider-specific and cannot be detected, deployment preflight and operator
review must catch it.

## Runtime Context

The Prisma store sets `app.current_org_id` inside transactions for tenant-owned
operations. Auth lookups that do not know the tenant yet use an explicit
service context for token/session resolution, then route handlers enforce
org/project authorization before tenant data reads or writes.

| Operation                                                | Context                                        |
| -------------------------------------------------------- | ---------------------------------------------- |
| Project, check-run, token, audit, dashboard reads/writes | `app.current_org_id`                           |
| Project-token lookup by hash                             | audited service context                        |
| CLI session membership lookup                            | service context, filtered by app authorization |
| Retention dry-run/execute                                | org context per affected org                   |
| Retention all-org discovery                              | explicit service context                       |
| Slack digest preview/send                                | org context through store dashboard queries    |
| Migrations and role grants                               | migration/admin URL only                       |

`/ready` returns a coarse runtime DB role classification such as
`non_owner_runtime`, not the raw username. Docker and hosted smokes should
require the non-owner classification before treating the environment as
pilot-ready.

## Provisioning Sketch

```sql
CREATE ROLE devdoctor_migrate LOGIN PASSWORD '<generated>';
CREATE ROLE devdoctor_app LOGIN PASSWORD '<generated>';
GRANT CONNECT, CREATE ON DATABASE devdoctor TO devdoctor_migrate;
GRANT CONNECT ON DATABASE devdoctor TO devdoctor_app;
GRANT USAGE, CREATE ON SCHEMA public TO devdoctor_migrate;
GRANT USAGE ON SCHEMA public TO devdoctor_app;
```

After migrations:

```sql
GRANT USAGE ON SCHEMA public, app TO devdoctor_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO devdoctor_app;
ALTER DEFAULT PRIVILEGES FOR ROLE devdoctor_migrate IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO devdoctor_app;
```

Run `NODE_ENV=production DEVDOCTOR_HOSTED_BETA=true pnpm deployment:preflight`
before starting the API.

## Review Rule

Tenant-owned Prisma access should go through `PrismaStore.withOrgContext` or an
explicit service-context helper with a narrow reason. Direct tenant-table access
from scripts must document whether it is org-scoped or service-scoped and must
have a regression test before paid design-partner use.
