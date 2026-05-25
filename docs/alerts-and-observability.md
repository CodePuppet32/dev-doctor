# Alerts And Observability

The API exposes a lightweight Prometheus-style `/metrics` endpoint. In
production or hosted beta, set `DEVDOCTOR_METRICS_TOKEN`; unauthenticated
metrics are denied unless `DEVDOCTOR_METRICS_ALLOW_UNAUTHENTICATED=1` is set
for an isolated environment.

Metrics use aggregate labels only. They must not include org names, repo names,
developer names, machine IDs, env values, DSNs, tokens, raw output, or raw
evidence.

## Key Metrics

| Metric                                        | Labels                            |
| --------------------------------------------- | --------------------------------- |
| `devdoctor_api_requests_total`                | route group, method, status class |
| `devdoctor_api_request_duration_ms_sum/count` | route group, method, status class |
| `devdoctor_check_run_uploads_accepted_total`  | idempotent                        |
| `devdoctor_check_run_uploads_rejected_total`  | reason                            |
| `devdoctor_evidence_rejections_total`         | reason                            |
| `devdoctor_auth_failures_total`               | reason                            |
| `devdoctor_rate_limited_requests_total`       | bucket                            |
| `devdoctor_project_token_validations_total`   | result                            |
| `devdoctor_slack_digest_preview_total`        | result                            |
| `devdoctor_slack_digest_send_total`           | result, mode                      |
| `devdoctor_database_readiness_failures_total` | none                              |

## Suggested Alerts

| Alert                    | Signal                                                              |
| ------------------------ | ------------------------------------------------------------------- |
| Upload rejection spike   | `devdoctor_check_run_uploads_rejected_total` increases sharply.     |
| Evidence rejection spike | `devdoctor_evidence_rejections_total` increases sharply.            |
| Auth failure spike       | `devdoctor_auth_failures_total` increases sharply.                  |
| Rate-limit spike         | `devdoctor_rate_limited_requests_total` sustained growth.           |
| DB readiness failure     | `devdoctor_database_readiness_failures_total > 0`.                  |
| Redis readiness failure  | API 503 with `RATE_LIMITER_UNAVAILABLE` or Redis health failure.    |
| Slack send failure       | `devdoctor_slack_digest_send_total{result="failure"}` increases.    |
| Retention failure        | Retention execute exits non-zero or missing completion audit event. |
| Webhook signature spike  | Webhook 401s for `/webhooks/github` increase.                       |
| 5xx rate                 | `devdoctor_api_requests_total{status_class="5xx"}` increases.       |

## Lightweight Alert Webhook

Phase 10A adds a minimal alert notifier for design-partner operations. It is
disabled by default.

| Env var                         | Purpose                                     |
| ------------------------------- | ------------------------------------------- |
| `DEVDOCTOR_ALERTS_ENABLED=true` | Enables alert delivery.                     |
| `DEVDOCTOR_ALERT_WEBHOOK_URL`   | HTTPS webhook that receives JSON alerts.    |
| `DEVDOCTOR_ALERTS_MIN_SEVERITY` | `info`, `warning`, or `critical`.           |
| `DEVDOCTOR_ALERTS_THRESHOLD`    | Optional spike threshold, defaults to `10`. |

Test delivery:

```bash
DEVDOCTOR_ALERTS_ENABLED=true \
DEVDOCTOR_ALERT_WEBHOOK_URL=https://alerts.example.test/devdoctor \
pnpm alerts:test
```

Dry run without sending:

```bash
node scripts/send-test-alert.mjs --dry-run
```

Payloads are aggregate operational events only. They redact tokens, DSNs, env
values, raw evidence, developer names, and machine identifiers before delivery.
Webhook failure is logged and does not crash normal API requests unless the
underlying request already needed to fail closed, such as rate-limiter
unavailability in hosted mode.

Currently wired events:

- DB readiness failure.
- Redis/rate-limiter failure.
- Upload rejection threshold.
- Unknown-token auth failure threshold.
- Rate-limit threshold.
- Slack digest send failure.
- Retention execution failure from the retention script.
- Hosted and Docker smoke script failure when alert env vars are configured.
