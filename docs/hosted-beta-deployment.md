# Hosted Beta Deployment

This runbook is for a small controlled hosted beta. It assumes separate API,
web, worker, and optional webhook services backed by managed Postgres and Redis.

## Architecture

- API: Fastify service from `apps/api/Dockerfile`.
- Web: Next.js dashboard from `apps/web/Dockerfile`.
- Worker: BullMQ worker from `apps/worker/Dockerfile`.
- Webhook: optional receiver from `apps/webhook/Dockerfile`.
- Postgres: required persistent store.
- Redis: required for worker queues and distributed API rate limits.

## Required Secrets And Env

API:

- `NODE_ENV=production`
- `DATABASE_URL` for the non-owner app runtime role
- `DATABASE_URL_MIGRATE` for migration/admin release steps
- `TOKEN_HASH_SECRET`
- `DEVDOCTOR_AUTH_MODE=disabled`
- `DEVDOCTOR_API_URL`
- `DEVDOCTOR_WEB_URL`
- `DEVDOCTOR_BETA_INVITE_CODE`
- `DEVDOCTOR_BETA_INVITE_ORG_ID`
- `DEVDOCTOR_BETA_INVITE_ROLE=developer` or `viewer`
- `REDIS_URL`
- `DEVDOCTOR_RATE_LIMIT_BACKEND=redis` when forcing Redis limiter selection
- `DEVDOCTOR_SLACK_DELIVERY_ENABLED=true` only after an org explicitly opts in
- `DEVDOCTOR_SLACK_WEBHOOK_URL` only for opted-in Slack incoming webhook delivery
- `DEVDOCTOR_METRICS_TOKEN` for hosted `/metrics`
- `DEVDOCTOR_ALERTS_ENABLED=true` and `DEVDOCTOR_ALERT_WEBHOOK_URL` for pilot operations alerts
- `DEVDOCTOR_ALERTS_MIN_SEVERITY=warning` or `critical`

Web:

- `NODE_ENV=production`
- `DEVDOCTOR_API_URL`
- public dashboard URL configured at the platform edge

Webhook:

- `WEBHOOK_GITHUB_SECRET` when `WEBHOOK_GITHUB_ENABLED` is not `false`
- leave Stripe disabled until signature verification is implemented

## TLS, Cookies, And Origin Policy

Terminate TLS at the platform edge. Serve the dashboard from one canonical HTTPS
origin. Dashboard session cookies are `httpOnly`, `SameSite=Lax`, `Secure` in
production, and path `/`. Mutating Next proxy routes require a same-origin
`Origin` header. Do not reintroduce direct browser calls to the API for project
token management.

## Persistence Fail-Closed Checks

Production API startup fails without `DATABASE_URL`, without a non-default
`TOKEN_HASH_SECRET`, or with `DEVDOCTOR_STORE=memory`. `/ready` returns HTTP 503
if the configured store cannot answer a simple readiness query.

Hosted/production API startup also rejects detectable owner/admin runtime DB
URLs. `DATABASE_URL` must use the non-owner app role and must not match
`DATABASE_URL_MIGRATE`. See `docs/db-roles-and-rls.md`.

Production and hosted beta also fail closed without Redis-backed rate limiting
unless `DEVDOCTOR_ALLOW_IN_MEMORY_RATE_LIMIT=1` is set for a documented isolated
exception.

Unhandled production API errors return stable safe envelopes with request IDs.
They do not expose stack traces, Prisma internals, validation payloads, tokens,
DSNs, env values, or raw evidence. See `docs/api/errors.md`.

## Deployment Steps

Generic hosted platform:

1. Create Postgres and Redis.
2. Set required API, web, worker, and webhook env vars.
3. Build images from the service Dockerfiles.
4. Run `DATABASE_URL="$DATABASE_URL_MIGRATE" pnpm exec prisma migrate deploy --schema prisma/schema.prisma` as a release step.
5. Seed only controlled beta org/project/invite data needed for pilots.
6. Start API and wait for `/health` and `/ready`.
7. Start web and verify `/login`.
8. Start worker if queues are part of the beta.
9. Start webhook only when a real secret is configured.
10. Run `scripts/smoke-hosted-beta.sh` against the environment.
11. Run `pnpm alerts:test` against the configured alert webhook.

Preflight before the release step:

```bash
NODE_ENV=production DEVDOCTOR_HOSTED_BETA=true pnpm deployment:preflight
```

The preflight checks required env vars, DB role separation, URL shape,
production auth mode, token hash secret posture, Redis rate-limit posture,
Slack delivery posture, alert webhook posture, webhook secret posture, and prints the
migration/readiness commands that should be part of the release checklist.

Docker Compose-style:

1. Start Postgres and Redis.
2. Run migrations with `DATABASE_URL_MIGRATE`.
3. Grant app-role table access and start API with non-owner `DATABASE_URL`.
4. Start web with `DEVDOCTOR_API_URL` pointing at the API service.
5. Start worker and webhook as separate services when enabled.

Render/Fly/Railway-style platforms should run migrations as a one-off release
command before starting new API/web/worker instances. Keep Postgres backups
enabled, pin service image tags for rollback, and route both API and dashboard
through HTTPS. The dashboard origin must match the cookie domain used by the
edge proxy.

## Health, Logs, And Audit

- API: `/health`, `/ready`.
- API metrics: `/metrics` with `DEVDOCTOR_METRICS_TOKEN`.
- API alerts: configured webhook plus `pnpm alerts:test` proof.
- Webhook: `/health`.
- Worker: startup logs for queue and Redis state.
- Audit logs: beta login success/failure, token create/revoke/auth failure,
  check-run upload, org/project creation, membership upsert, forbidden access,
  retention dry-run/execute, and Slack digest send.

Do not log bearer tokens, invite codes, env values, DSNs, raw evidence, or raw
command output.

## Invite Setup

Use one configured org for the beta invite. Prefer `developer` for pilots who
need upload and dashboard access, or `viewer` for read-only review. Elevated
roles require `DEVDOCTOR_BETA_ALLOW_ELEVATED_INVITE_ROLE=1` and should be used
only for named admins.

## Migration And Rollback

Run `docs/migration-runbook.md` before deploying schema changes. Use
`docs/rollback-runbook.md` for bad releases. Prefer forward fixes for database
changes unless a reviewed restore plan is already approved.

Changing `TOKEN_HASH_SECRET` invalidates existing project tokens and CLI
sessions. Rotate it only with an announced token reissue window or as an
emergency revocation.
