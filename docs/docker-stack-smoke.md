# Docker Stack Smoke

`scripts/docker-stack-smoke.sh` builds and runs the Dockerized API, web, worker,
and webhook services with Postgres and Redis.

## What It Proves

| Step           | Check                                                                     |
| -------------- | ------------------------------------------------------------------------- |
| Compose config | `docker compose config --quiet`.                                          |
| Images         | API, web, worker, and webhook images build from Dockerfiles.              |
| Database       | Postgres starts with separate migrate and app roles.                      |
| Migration      | `prisma migrate deploy` runs with the migration role.                     |
| Grants         | App role receives DML grants after migrations.                            |
| API            | Starts in production/hosted mode with non-owner `DATABASE_URL`.           |
| Web            | Root page responds.                                                       |
| Worker         | Logs startup and queue registration.                                      |
| Webhook        | `/health` responds with production-safe test secret.                      |
| Metrics        | `/metrics` responds only with the configured metrics token.               |
| OpenAPI        | `/openapi.json` responds.                                                 |
| Upload         | A seeded project token uploads a sanitized check run.                     |
| Dashboard APIs | Health, top failures, stack, check-run detail, and org dashboard respond. |
| Audit          | Upload audit entry exists and does not include token material.            |
| Shutdown       | Stack is brought down cleanly unless keep-running is set.                 |

Ports default to `14080` API, `13080` web, `14100` webhook, `55433` Postgres,
and `56380` Redis. Override with `DEVDOCTOR_BETA_SMOKE_*_PORT` variables.

Set `DEVDOCTOR_BETA_SMOKE_KEEP_RUNNING=1` to inspect containers after a run.
Otherwise the script shuts the stack down and removes volumes.

## Commands

Config-only dry run:

```bash
DEVDOCTOR_SMOKE_DRY_RUN=1 bash scripts/docker-stack-smoke.sh
```

Full runtime smoke:

```bash
DEVDOCTOR_BETA_SMOKE_API_PORT=14080 \
DEVDOCTOR_BETA_SMOKE_WEB_PORT=13080 \
DEVDOCTOR_BETA_SMOKE_WEBHOOK_PORT=14100 \
bash scripts/docker-stack-smoke.sh
```

The compose stack seeds a deterministic smoke org, project, project token, and
admin session inside the temporary database. The printed output includes only
token prefixes. Override `DEVDOCTOR_SMOKE_ORG_ID`,
`DEVDOCTOR_SMOKE_PROJECT_ID`, `DEVDOCTOR_SMOKE_PROJECT_TOKEN`, or
`DEVDOCTOR_SMOKE_ADMIN_TOKEN` only in isolated smoke environments.

The same smoke is available as the manual `Docker stack smoke` GitHub Actions
workflow for machines that do not have a local Docker daemon.
