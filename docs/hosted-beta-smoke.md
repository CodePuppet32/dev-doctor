# Hosted Beta Smoke

`scripts/smoke-hosted-beta.sh` verifies a hosted or hosted-like beta without
requiring Docker on the smoke runner.

Prerequisites: Bash, `curl`, Node.js, and a built DevDoctor CLI at
`dist/devdoctor` or `DEVDOCTOR_CLI`.

## Required Environment

| Env var                   | Purpose                                      |
| ------------------------- | -------------------------------------------- |
| `DEVDOCTOR_API_URL`       | Hosted API base URL.                         |
| `DEVDOCTOR_WEB_URL`       | Hosted dashboard base URL.                   |
| `DEVDOCTOR_ORG_ID`        | Test organization ID.                        |
| `DEVDOCTOR_PROJECT_ID`    | Default project ID.                          |
| `DEVDOCTOR_PROJECT_TOKEN` | Scoped project token for upload/read checks. |

Optional: `DEVDOCTOR_NODE_PROJECT_ID`, `DEVDOCTOR_PYTHON_PROJECT_ID`,
`DEVDOCTOR_NODE_PROJECT_TOKEN`, `DEVDOCTOR_PYTHON_PROJECT_TOKEN`,
`DEVDOCTOR_ADMIN_TOKEN` for admin-only Slack/audit checks,
`DEVDOCTOR_SMOKE_DASHBOARD_AUTH_PATH`, `DEVDOCTOR_SMOKE_DRY_RUN=1`, and alert
env vars for smoke-failure alerts.

Slack send is skipped by default. To send to a test webhook, set all of:

```bash
DEVDOCTOR_ADMIN_TOKEN=ddc_...
DEVDOCTOR_SMOKE_SKIP_SLACK_SEND=0
DEVDOCTOR_SMOKE_SEND_SLACK=1
DEVDOCTOR_SMOKE_SLACK_TEST_WEBHOOK_URL=https://hooks.slack.test/...
```

## Coverage

| Check                                | Notes                                                      |
| ------------------------------------ | ---------------------------------------------------------- |
| `/health`, `/ready`, `/openapi.json` | API liveness, dependency readiness, contract availability. |
| Web root and auth path               | Dashboard/landing app and `/login` respond.                |
| `auth/whoami`                        | Token resolves without printing token material.            |
| Node and Python examples             | CLI runs local-only first, then uploads sanitized results. |
| Health/top failures/stack            | Dashboard API reads work for uploaded projects.            |
| Slack preview/send                   | Preview runs with admin token; send requires test webhook. |
| Audit logs                           | Queried only when an admin token is supplied.              |
| Secret canary                        | Fails if canary appears in API responses.                  |

## Commands

Dry-run wiring:

```bash
DEVDOCTOR_API_URL=https://api.example.test \
DEVDOCTOR_WEB_URL=https://app.example.test \
DEVDOCTOR_SMOKE_DRY_RUN=1 \
bash scripts/smoke-hosted-beta.sh
```

Full smoke:

```bash
DEVDOCTOR_API_URL=https://api.example.test \
DEVDOCTOR_WEB_URL=https://app.example.test \
DEVDOCTOR_ORG_ID=00000000-0000-4000-8000-000000000001 \
DEVDOCTOR_PROJECT_ID=00000000-0000-4000-8000-000000000002 \
DEVDOCTOR_PROJECT_TOKEN=ddp_... \
DEVDOCTOR_ADMIN_TOKEN=ddc_... \
bash scripts/smoke-hosted-beta.sh
```

The manual workflow `.github/workflows/hosted-beta-smoke.yml` is dispatch-only
and accepts API URL, web URL, org/project IDs, project-token secret name,
optional admin-token secret name, optional Slack test webhook secret name,
Slack skip flag, and dry-run flag.
