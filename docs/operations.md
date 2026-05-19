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

Phase 5 includes lightweight in-process limits for device start, device poll, and check-run upload. Production should replace these with distributed rate limits at the edge or API tier.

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

`DEVDOCTOR_CHECK_RUN_RETENTION_DAYS` defaults to `90`. Destructive retention deletion is intentionally deferred until a scheduled job is designed and tested.
