# Postgres Integration Tests

Normal `pnpm test` remains fast and uses the in-memory store. The Postgres lane is opt-in.

## Start Infra

Use the test compose project to avoid collisions with an existing local Postgres on 5432:

```bash
pnpm db:test:up
pnpm db:test:migrate
```

This defaults to Postgres on host port `55432` and Redis on `56379`.

## Run

```bash
pnpm test:postgres
```

Equivalent package script:

```bash
RUN_POSTGRES_TESTS=1 DATABASE_URL=postgresql://devdoctor:devdoctor@localhost:55432/devdoctor npx pnpm@9.15.4 --filter @devdoctor/api test:integration
```

## Coverage

The lane creates an org, project, project token, and real check runs in Postgres, then verifies idempotent upload, token listing without plaintext, run detail, filtered run listing, project health, top failures, stack tags, dashboard metrics, audit logs, forbidden evidence rejection, expired and revoked token rejection, cross-project rejection, and cross-org rejection.

## Cleanup

Tests create unique org slugs and delete their org after completion. For a full local reset:

```bash
pnpm db:test:reset
pnpm db:test:up
pnpm db:test:migrate
```

PowerShell uses the same pnpm scripts.
