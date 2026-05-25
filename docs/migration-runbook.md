# Migration Runbook

This runbook covers Prisma migrations for the controlled hosted beta.

## Preflight

1. Confirm the target `DATABASE_URL_MIGRATE`.
2. Confirm `DATABASE_URL` is a separate non-owner app role.
3. Take a database backup or snapshot.
4. Confirm the application image and migration commit match.
5. Run `pnpm exec prisma validate --schema prisma/schema.prisma`.
6. Review pending migrations under `prisma/migrations/`.

## Deploy

```bash
DATABASE_URL="$DATABASE_URL_MIGRATE" pnpm exec prisma migrate deploy --schema prisma/schema.prisma
```

Run migrations before shifting traffic to new API/web/worker images.

## Verify

```bash
DATABASE_URL="$DATABASE_URL_MIGRATE" pnpm exec prisma validate --schema prisma/schema.prisma
DATABASE_URL="$DATABASE_URL_MIGRATE" pnpm exec prisma migrate status --schema prisma/schema.prisma
```

Then verify:

- API `/ready` returns HTTP 200.
- API starts with non-owner `DATABASE_URL`.
- Beta login still creates a session.
- Project token list/create/revoke works through the dashboard proxy.
- A check-run upload succeeds with a scoped project token.
- Audit logs contain the expected beta security events.

## Failed Migration

1. Stop the rollout.
2. Keep the old application version serving if it is still compatible.
3. Inspect the failed migration and database state.
4. Prefer a forward-fix migration.
5. Restore from backup only when data integrity is compromised or the schema is
   unusable.

## Rollback Limits

Prisma migrations are forward-only in this beta. Do not manually delete rows
from `_prisma_migrations` unless the database has been restored to a matching
snapshot.

## Restore Procedure

1. Stop writers.
2. Restore the pre-migration database snapshot.
3. Deploy the previously compatible service images.
4. Run `/ready` and the beta smoke verification.
5. Record the incident and prepare a forward-fix migration before retrying.
