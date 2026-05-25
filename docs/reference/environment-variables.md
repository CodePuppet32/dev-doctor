# Environment Variables

Last reviewed: 2026-05-24  
Status: controlled beta reference

This page lists environment variables used by the CLI, API, web app, worker,
webhook, scripts, and smoke tests.

## Who This Page Is For

Developers scripting the CLI and operators deploying the hosted beta.

## CLI And Upload

| Variable                  | Purpose                                                         |
| ------------------------- | --------------------------------------------------------------- |
| `DEVDOCTOR_API_URL`       | API base URL; defaults to `http://localhost:4000` in CLI paths. |
| `DEVDOCTOR_ORG_ID`        | Org ID for upload.                                              |
| `DEVDOCTOR_PROJECT_ID`    | Project ID for upload.                                          |
| `DEVDOCTOR_PROJECT_SLUG`  | Optional project slug for upload payload/dashboard URL.         |
| `DEVDOCTOR_PROJECT_TOKEN` | Scoped project token for upload.                                |
| `DEVDOCTOR_CLI`           | Override CLI path in hosted smoke/pilot validation scripts.     |
| `DEVDOCTOR_CLI_BIN`       | Override CLI path in demo upload script.                        |

## API Runtime

| Variable                                           | Purpose                                                          |
| -------------------------------------------------- | ---------------------------------------------------------------- |
| `NODE_ENV`                                         | Runtime environment; production enables fail-closed checks.      |
| `PORT`                                             | API listen port; default `4000`.                                 |
| `HOST`                                             | API listen host; default `0.0.0.0`.                              |
| `DATABASE_URL`                                     | Runtime DB URL; hosted/prod must be non-owner app role.          |
| `DATABASE_URL_MIGRATE`                             | Migration/admin DB URL for release steps.                        |
| `TOKEN_HASH_SECRET`                                | HMAC secret for sessions, device codes, and project tokens.      |
| `DEVDOCTOR_AUTH_MODE`                              | `development` for local dev; disabled/production-safe otherwise. |
| `DEVDOCTOR_ALLOW_DEVELOPMENT_AUTH_IN_PRODUCTION`   | Explicit isolated override for production development auth.      |
| `DEVDOCTOR_HOSTED_BETA`                            | Hosted beta posture flag.                                        |
| `DEVDOCTOR_REQUIRE_PERSISTENCE`                    | Require persistent store.                                        |
| `DEVDOCTOR_STORE` / `DEVDOCTOR_API_STORE`          | Store mode override; memory only for explicit local dev/test.    |
| `DEVDOCTOR_ALLOW_OWNER_DATABASE_URL_IN_PRODUCTION` | Emergency override for owner URL guard; avoid in hosted beta.    |
| `REDIS_URL`                                        | Redis for queues and hosted/production rate limits.              |
| `DEVDOCTOR_RATE_LIMIT_BACKEND`                     | `memory` or `redis`.                                             |
| `DEVDOCTOR_ALLOW_IN_MEMORY_RATE_LIMIT`             | Explicit isolated memory rate-limit override.                    |
| `DEVDOCTOR_METRICS_TOKEN`                          | Bearer token for hosted `/metrics`.                              |
| `DEVDOCTOR_METRICS_ALLOW_UNAUTHENTICATED`          | Local/testing metrics override.                                  |

## Auth And Dashboard

| Variable                                    | Purpose                                                         |
| ------------------------------------------- | --------------------------------------------------------------- |
| `DEVDOCTOR_WEB_URL`                         | Canonical web URL for links and auth flows.                     |
| `NEXT_PUBLIC_DEVDOCTOR_API_URL`             | Public API URL for web build/runtime where needed.              |
| `DEVDOCTOR_BETA_INVITE_CODE`                | Controlled beta browser invite code.                            |
| `DEVDOCTOR_BETA_INVITE_ORG_ID`              | Org assigned by invite login.                                   |
| `DEVDOCTOR_BETA_INVITE_ROLE`                | Invite role, normally `developer` or `viewer`.                  |
| `DEVDOCTOR_BETA_ALLOW_ELEVATED_INVITE_ROLE` | Allows maintainer/admin/owner invite roles when explicitly set. |
| `DEVDOCTOR_DEV_USER_EMAIL`                  | Development auth user email fallback.                           |
| `DEVDOCTOR_AUDIT_DEVELOPMENT_AUTH_ORG_ID`   | Optional org ID for development auth audit.                     |
| `DEVDOCTOR_AUDIT_DEVICE_START_ORG_ID`       | Optional org ID for device-start audit.                         |

## Slack

| Variable                           | Purpose                                         |
| ---------------------------------- | ----------------------------------------------- |
| `DEVDOCTOR_SLACK_DELIVERY_ENABLED` | Must be `true` to send through webhook.         |
| `DEVDOCTOR_SLACK_WEBHOOK_URL`      | Incoming webhook URL for opted-in org delivery. |
| `DEVDOCTOR_SLACK_MOCK_SEND`        | Local/test mock send mode.                      |

## Retention

| Variable                             | Purpose                                        |
| ------------------------------------ | ---------------------------------------------- |
| `DEVDOCTOR_CHECK_RUN_RETENTION_DAYS` | API default retention setting; default `90`.   |
| `DEVDOCTOR_RETENTION_DAYS`           | Retention script cutoff; default `90`.         |
| `DEVDOCTOR_RETENTION_ORG_ID`         | Optional org scope for retention.              |
| `DEVDOCTOR_RETENTION_AUDIT_ORG_ID`   | Audit org when global dry run affects no rows. |
| `DEVDOCTOR_RETENTION_MODE`           | Set `execute` as alternate execute switch.     |
| `DEVDOCTOR_RETENTION_CONFIRM`        | Must be `delete-old-check-runs` for execute.   |

## Webhook

| Variable                 | Purpose                                          |
| ------------------------ | ------------------------------------------------ |
| `WEBHOOK_GITHUB_ENABLED` | Set `false` to disable GitHub webhook receiver.  |
| `WEBHOOK_GITHUB_SECRET`  | Required for production enabled GitHub webhooks. |

## Smoke Tests

| Variable                            | Purpose                                          |
| ----------------------------------- | ------------------------------------------------ |
| `DEVDOCTOR_SMOKE_START_SERVICES`    | Local beta smoke service startup toggle.         |
| `DEVDOCTOR_SMOKE_DRY_RUN`           | Hosted smoke dry-run mode.                       |
| `DEVDOCTOR_SMOKE_SEND_SLACK`        | Hosted smoke Slack send toggle.                  |
| `DEVDOCTOR_ADMIN_TOKEN`             | Admin token for hosted smoke Slack/audit checks. |
| `DEVDOCTOR_NODE_PROJECT_ID`         | Hosted smoke Node project override.              |
| `DEVDOCTOR_PYTHON_PROJECT_ID`       | Hosted smoke Python project override.            |
| `DEVDOCTOR_NODE_PROJECT_TOKEN`      | Hosted smoke Node token override.                |
| `DEVDOCTOR_PYTHON_PROJECT_TOKEN`    | Hosted smoke Python token override.              |
| `DEVDOCTOR_BETA_SMOKE_PROJECT`      | Docker smoke compose project name.               |
| `DEVDOCTOR_BETA_SMOKE_KEEP_RUNNING` | Keep Docker smoke stack running.                 |
| `DEVDOCTOR_BETA_SMOKE_API_PORT`     | Docker smoke API port.                           |
| `DEVDOCTOR_BETA_SMOKE_WEB_PORT`     | Docker smoke web port.                           |
| `DEVDOCTOR_BETA_SMOKE_WEBHOOK_PORT` | Docker smoke webhook port.                       |

## Related Pages

- [Deployment And Operations](../deployment/overview.md)
- [CLI Command Reference](../cli/command-reference.md)
