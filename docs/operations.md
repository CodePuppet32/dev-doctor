# Operations

## Environment

Required for Prisma/Postgres runtime:

- `DATABASE_URL`
- `DATABASE_URL_MIGRATE` for migrations and release steps
- `TOKEN_HASH_SECRET` outside `NODE_ENV=test`

Recommended for local beta:

- `NODE_ENV`
- `REDIS_URL`
- `DEVDOCTOR_AUTH_MODE`
- `DEVDOCTOR_API_URL`
- `DEVDOCTOR_WEB_URL`
- `NEXT_PUBLIC_DEVDOCTOR_API_URL`
- `TOKEN_HASH_SECRET`
- `DEVDOCTOR_CHECK_RUN_RETENTION_DAYS`
- `DEVDOCTOR_RATE_LIMIT_BACKEND=redis`
- `DEVDOCTOR_ALERTS_ENABLED`
- `DEVDOCTOR_ALERT_WEBHOOK_URL`
- `DEVDOCTOR_ALERTS_MIN_SEVERITY`
- `DEVDOCTOR_SLACK_DELIVERY_ENABLED`
- `DEVDOCTOR_SLACK_WEBHOOK_URL`

`TOKEN_HASH_SECRET` is used to hash CLI sessions, device codes, and project tokens. Production and hosted beta must set a non-default value. Changing it invalidates existing CLI sessions, browser sessions, device codes, and project tokens.

Use `DEVDOCTOR_STORE=memory` only for explicit local development outside production. `NODE_ENV=production`, `DEVDOCTOR_REQUIRE_PERSISTENCE=true`, and hosted beta mode require Postgres and refuse memory storage.

Hosted and production API runtime must use a non-owner app DB role in
`DATABASE_URL`. Migrations use `DATABASE_URL_MIGRATE`; see
`docs/db-roles-and-rls.md`.

## Startup

The API logs service name, environment, auth mode, DB configuration, Redis configuration, and a warning when development auth is enabled. The worker logs service name, environment, Redis configuration, and queue names.

## Readiness

- `GET /health` is a lightweight process check.
- `GET /ready` verifies the active store. Prisma mode runs a simple DB query
  and returns a coarse runtime DB role classification.
- When persistence is required but unavailable, startup fails or `/ready` returns HTTP 503.

Readiness output never includes secrets.

## Metrics

`GET /metrics` exposes aggregate Prometheus-style counters. In production or
hosted beta, set `DEVDOCTOR_METRICS_TOKEN` and send
`Authorization: Bearer <token>`. Metrics labels are route groups, status
classes, result classes, and safe reason enums only. See
`docs/alerts-and-observability.md`.

## Alerts

Operational alerts are disabled by default. For design-partner pilots, set
`DEVDOCTOR_ALERTS_ENABLED=true`, `DEVDOCTOR_ALERT_WEBHOOK_URL`, and
`DEVDOCTOR_ALERTS_MIN_SEVERITY=warning` or `critical`, then run:

```bash
pnpm alerts:test
```

Alert payloads are redacted and aggregate-only. They do not contain tokens,
DSNs, env values, raw evidence, developer names, or machine identifiers.

## Rate Limits

Phase 8 supports memory and Redis-backed rate limits. Local/test uses memory by
default. Production and hosted beta require `REDIS_URL` unless
`DEVDOCTOR_ALLOW_IN_MEMORY_RATE_LIMIT=1` is set for an explicitly isolated
exception. See `docs/rate-limiting.md`.

## Audit Logs

The API records key beta events:

- `login`
- `logout`
- `device_code.approved`
- `project_token.created`
- `project_token.revoked`
- `project_token.failed_auth`
- `project_token.used_for_upload`
- `check_run.uploaded`
- `access.forbidden`
- `beta_login.failed`
- `beta_login.succeeded`
- `organization.created`
- `project.created`
- `membership.upserted`
- `auth.failure`

Audit metadata avoids full tokens, raw evidence, env values, DSNs, and command output.

## Retention

`DEVDOCTOR_CHECK_RUN_RETENTION_DAYS` defaults to `90`.
`pnpm retention:dry-run` reports old check-run/check-result rows.
`pnpm retention:execute` requires
`--confirm=delete-old-check-runs`, deletes check-run data only, and audits
started/completed events. Retention counts and deletes each org under
`app.current_org_id`; all-org discovery uses an explicit service context. Audit
logs are retained by default. See
`docs/data-retention.md`.

## Slack Digest

Slack delivery is disabled by default. Preview is available through the API for
authorized org readers. Sending requires admin/owner, explicit
`DEVDOCTOR_SLACK_DELIVERY_ENABLED=true` plus
`DEVDOCTOR_SLACK_WEBHOOK_URL`, or `DEVDOCTOR_SLACK_MOCK_SEND=true` in local
tests. Digests stay aggregate-only.
