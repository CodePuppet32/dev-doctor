# Postgres Integration Tests

Normal `pnpm test` remains fast and uses the in-memory store. The Postgres lane is opt-in.

## Start Infra

```bash
docker compose -f infra/docker-compose.yml up -d postgres redis
DATABASE_URL=postgresql://devdoctor:devdoctor@localhost:5432/devdoctor npx prisma migrate deploy --schema prisma/schema.prisma
```

## Run

```bash
RUN_POSTGRES_TESTS=1 DATABASE_URL=postgresql://devdoctor:devdoctor@localhost:5432/devdoctor npx pnpm@9.15.4 test:integration
```

Equivalent package script:

```bash
RUN_POSTGRES_TESTS=1 DATABASE_URL=postgresql://devdoctor:devdoctor@localhost:5432/devdoctor npx pnpm@9.15.4 --filter @devdoctor/api test:integration
```

## Coverage

The lane creates an org, project, project token, and real check run in Postgres, then verifies idempotent upload, filtered run listing, project health, top failures, stack tags, forbidden evidence rejection, revoked token rejection, and cross-org rejection.

## Cleanup

Tests create unique org slugs and delete their org after completion. For a full local reset:

```bash
docker compose -f infra/docker-compose.yml down -v
docker compose -f infra/docker-compose.yml up -d postgres redis
DATABASE_URL=postgresql://devdoctor:devdoctor@localhost:5432/devdoctor npx prisma migrate deploy --schema prisma/schema.prisma
```
