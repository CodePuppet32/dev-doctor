# Operations

## Environment

Required for Prisma/Postgres runtime:

- `DATABASE_URL`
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
- `DEVDOCTOR_SLACK_DELIVERY_ENABLED`
- `DEVDOCTOR_SLACK_WEBHOOK_URL`

`TOKEN_HASH_SECRET` is used to hash CLI sessions, device codes, and project tokens. Production and hosted beta must set a non-default value. Changing it invalidates existing CLI sessions, browser sessions, device codes, and project tokens.

Use `DEVDOCTOR_STORE=memory` only for explicit local development outside production. `NODE_ENV=production`, `DEVDOCTOR_REQUIRE_PERSISTENCE=true`, and hosted beta mode require Postgres and refuse memory storage.

## Startup

The API logs service name, environment, auth mode, DB configuration, Redis configuration, and a warning when development auth is enabled. The worker logs service name, environment, Redis configuration, and queue names.

## Readiness

- `GET /health` is a lightweight process check.
- `GET /ready` verifies the active store. Prisma mode runs a simple DB query.
- When persistence is required but unavailable, startup fails or `/ready` returns HTTP 503.

Readiness output never includes secrets.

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

`DEVDOCTOR_RETENTION_DAYS` defaults to `90`. `pnpm retention:dry-run` reports
old check-run/check-result rows. `pnpm retention:execute` requires
`--confirm=delete-old-check-runs`, deletes check-run data only, and audits
started/completed events. Audit logs are retained by default. See
`docs/data-retention.md`.

## Slack Digest

Slack delivery is disabled by default. Preview is available through the API for
authorized org readers. Sending requires admin/owner, explicit
`DEVDOCTOR_SLACK_DELIVERY_ENABLED=true` plus
`DEVDOCTOR_SLACK_WEBHOOK_URL`, or `DEVDOCTOR_SLACK_MOCK_SEND=true` in local
tests. Digests stay aggregate-only.
