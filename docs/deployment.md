# Controlled Beta Deployment

This phase prepares deployment configuration but does not auto-deploy.

## Services

- API: `apps/api/Dockerfile`
- Web dashboard: `apps/web/Dockerfile`
- Worker: `apps/worker/Dockerfile`
- Webhook receiver: `apps/webhook/Dockerfile`
- Postgres 16
- Redis 7

## Required API Environment

- `NODE_ENV=production`
- `DATABASE_URL`
- `DEVDOCTOR_AUTH_MODE`
- `DEVDOCTOR_WEB_URL`
- `DEVDOCTOR_API_URL`
- `TOKEN_HASH_SECRET`
- `REDIS_URL` when worker-backed features are enabled
- `DEVDOCTOR_BETA_INVITE_CODE` for invite-only browser login
- `DEVDOCTOR_BETA_INVITE_ORG_ID` for invite org routing
- `DEVDOCTOR_BETA_INVITE_ROLE` set to `developer` or `viewer` for pilots

Production startup refuses `DEVDOCTOR_AUTH_MODE=development` unless `DEVDOCTOR_ALLOW_DEVELOPMENT_AUTH_IN_PRODUCTION=1` is set. Use that override only for isolated beta demos. The API also refuses production startup without `DATABASE_URL`, without a non-default `TOKEN_HASH_SECRET`, or with `DEVDOCTOR_STORE=memory`.

## Web Environment

- `DEVDOCTOR_API_URL`
- `NEXT_PUBLIC_DEVDOCTOR_API_URL` only if client-side direct API access is reintroduced
- `DEVDOCTOR_DEMO_ORG_ID` for local demo navigation fallback

## Migrations And Seed

```bash
DATABASE_URL=postgresql://... pnpm exec prisma migrate deploy --schema prisma/schema.prisma
DATABASE_URL=postgresql://... pnpm db:seed
```

Use seed only for demo/beta environments, not production tenant provisioning.

## Readiness

- API: `GET /health`, `GET /ready`
- Webhook: `GET /health`
- Worker: startup log includes queue names and Redis configuration state

`/ready` checks database connectivity when the API is using Prisma and returns HTTP 503 when persistence is unavailable.

## Local Docker Compose

```bash
DEVDOCTOR_POSTGRES_PORT=55432 DEVDOCTOR_REDIS_PORT=56379 docker compose -p devdoctor-test -f infra/docker-compose.yml up -d postgres redis
DATABASE_URL=postgresql://devdoctor:devdoctor@localhost:55432/devdoctor pnpm db:test:migrate
```

## Hosted Notes

Render, Fly, Railway, and similar platforms should run the web, API, worker, and webhook as separate services with shared Postgres and Redis. Run migrations as a release step before shifting traffic.

See `docs/hosted-beta-deployment.md`, `docs/migration-runbook.md`, and `docs/rollback-runbook.md` for the controlled hosted beta runbooks.

## Rollback

Keep old CLI artifacts available. For service rollback, redeploy the previous image and avoid rolling back database migrations unless a reviewed down-migration exists.

## Logs

Do not log bearer tokens, project tokens, env values, DSNs, private keys, raw command output, or blocked evidence. Audit logs include token prefixes only.

## Preflight

For controlled hosted beta deployment, use `docs/hosted-beta-deployment.md` as
the operating runbook and run:

```bash
NODE_ENV=production DEVDOCTOR_HOSTED_BETA=true pnpm deployment:preflight
pnpm exec prisma migrate deploy --schema prisma/schema.prisma
```

The preflight does not deploy anything. It validates required environment
posture, points at the migration command, and reminds operators to verify
`/ready` and the dashboard login route after deployment.
