# Deployment And Operations

Last reviewed: 2026-05-24  
Status: hosted beta operations guide

Hosted beta runs the API, web dashboard, worker, optional webhook service,
Postgres, and Redis with fail-closed safety checks.

## Who This Page Is For

Operators deploying the controlled beta, platform engineers validating release
readiness, and security reviewers inspecting production posture.

## Prerequisites

- Built service images or platform build pipeline.
- Managed or compose-provided Postgres.
- Redis for worker queues and hosted/production rate limiting.
- Separate migration/admin and app runtime database roles.

## Services

| Service  | Path                   | Required                         |
| -------- | ---------------------- | -------------------------------- |
| API      | `apps/api`             | yes                              |
| Web      | `apps/web`             | yes                              |
| Worker   | `apps/worker`          | yes for async rollups/queues     |
| Webhook  | `apps/webhook`         | optional, only with real secrets |
| Postgres | `prisma/schema.prisma` | yes                              |
| Redis    | `REDIS_URL`            | yes for hosted/production        |

## Required API Environment

```bash
NODE_ENV=production
DEVDOCTOR_HOSTED_BETA=true
DATABASE_URL=postgresql://devdoctor_app:<generated>@db.example/devdoctor
DATABASE_URL_MIGRATE=postgresql://devdoctor_migrate:<generated>@db.example/devdoctor
TOKEN_HASH_SECRET=<generated-32-plus-char-secret>
DEVDOCTOR_AUTH_MODE=disabled
DEVDOCTOR_API_URL=https://api.devdoctor.example
DEVDOCTOR_WEB_URL=https://app.devdoctor.example
REDIS_URL=redis://redis.example:6379
DEVDOCTOR_RATE_LIMIT_BACKEND=redis
DEVDOCTOR_METRICS_TOKEN=<generated-metrics-token>
```

Optional beta env:

```bash
DEVDOCTOR_BETA_INVITE_CODE=<invite-code>
DEVDOCTOR_BETA_INVITE_ORG_ID=<org-id>
DEVDOCTOR_BETA_INVITE_ROLE=developer
DEVDOCTOR_SLACK_DELIVERY_ENABLED=false
DEVDOCTOR_SLACK_WEBHOOK_URL=
WEBHOOK_GITHUB_SECRET=<set-only-if-webhook-enabled>
```

## Secret Generation

Use deployment-specific generated values. Do not use local defaults in hosted
beta. Changing `TOKEN_HASH_SECRET` invalidates existing sessions and project
tokens.

## Database Roles And RLS

Use `DATABASE_URL_MIGRATE` only for migrations and grants. Use `DATABASE_URL`
for runtime traffic with a non-owner app role. Hosted/production startup rejects
detectable owner/admin runtime URLs and rejects matching runtime/migration URLs.

See existing runbook: [DB Roles And RLS](../db-roles-and-rls.md).

## Migrations And Rollback

Release step:

```bash
DATABASE_URL="$DATABASE_URL_MIGRATE" pnpm exec prisma migrate deploy --schema prisma/schema.prisma
```

Before deploy:

```bash
NODE_ENV=production DEVDOCTOR_HOSTED_BETA=true pnpm deployment:preflight
```

Rollback guidance:

- Prefer forward fixes for schema changes.
- Keep backups enabled.
- Pin image tags so app rollback is separate from DB restore.
- Use [Migration Runbook](../migration-runbook.md) and
  [Rollback Runbook](../rollback-runbook.md).

## Readiness

- `GET /health`: process liveness.
- `GET /ready`: dependency readiness, including persistence.
- `/ready` returns HTTP 503 when the store cannot answer readiness.

## Metrics And Alerts

`GET /metrics` exposes aggregate Prometheus-style metrics. In hosted beta,
provide:

```http
Authorization: Bearer <DEVDOCTOR_METRICS_TOKEN>
```

Metric labels are safe enums: route group, status class, result, mode, and
reason. They must not contain tokens, env values, DSNs, raw evidence, user
names, or machine IDs.

See existing runbook: [Alerts And Observability](../alerts-and-observability.md).

## Rate Limiting

Hosted/production requires Redis-backed rate limiting unless an explicit
isolated exception sets:

```bash
DEVDOCTOR_ALLOW_IN_MEMORY_RATE_LIMIT=1
```

Use that override only for a documented isolated beta exception.

## Slack Digest Delivery

Send is disabled by default. Enable only for an opted-in org:

```bash
DEVDOCTOR_SLACK_DELIVERY_ENABLED=true
DEVDOCTOR_SLACK_WEBHOOK_URL=<incoming-webhook-url>
```

Send is admin/owner gated, rate-limited, audited, and aggregate-only.

## Retention

Dry run:

```bash
DATABASE_URL="$DATABASE_URL" pnpm retention:dry-run
```

Execute:

```bash
DATABASE_URL="$DATABASE_URL" pnpm retention:execute
```

Execute requires confirmation `delete-old-check-runs`, deletes check-run and
check-result rows older than the configured cutoff, and keeps audit logs.

## Webhook Secret Behavior

The webhook service should run only when a real `WEBHOOK_GITHUB_SECRET` is
configured. Stripe remains disabled until signature verification exists.

## Smoke Tests

Local beta smoke:

```bash
pnpm db:test:up
pnpm db:test:migrate
TOKEN_HASH_SECRET=devdoctor-local-smoke-token-hash-secret DATABASE_URL=postgresql://devdoctor:devdoctor@localhost:55432/devdoctor pnpm db:seed
pnpm cli:build
scripts/smoke-beta.sh
```

Hosted beta smoke:

```bash
DEVDOCTOR_API_URL=https://api.devdoctor.example \
DEVDOCTOR_WEB_URL=https://app.devdoctor.example \
DEVDOCTOR_ORG_ID=<org-id> \
DEVDOCTOR_PROJECT_ID=<project-id> \
DEVDOCTOR_PROJECT_TOKEN=ddp_example_project_token_do_not_use \
scripts/smoke-hosted-beta.sh
```

Docker stack smoke:

```bash
scripts/docker-stack-smoke.sh
```

## Incident Basics

1. Stop optional Slack sends and webhook receivers first if sensitive routing is
   suspected.
2. Revoke affected project tokens.
3. Rotate `TOKEN_HASH_SECRET` only when session/token invalidation is intended.
4. Disable upload by telling teams to use `--no-upload`.
5. Preserve audit logs.
6. Use retention execute only for approved data deletion, not emergency log
   tampering.

## Related Pages

- [Environment Variables](../reference/environment-variables.md)
- Existing hosted runbook: [Hosted Beta Deployment](../hosted-beta-deployment.md)
- Existing operations runbook: [Operations](../operations.md)
- Existing Docker smoke doc: [Docker Stack Smoke](../docker-stack-smoke.md)
