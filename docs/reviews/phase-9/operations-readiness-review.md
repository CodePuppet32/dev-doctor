# Phase 9 Operations Readiness Review

## Summary

Hosted operations are close to a beta-grade shape but are not yet proven enough for paid customers or broader hosted beta. Deployment docs, preflight checks, fail-closed startup, readiness endpoints, rate limiting, Redis support, metrics, retention scripts, smoke scripts, and runbooks exist. The gaps are live proof and production operation wiring.

Operational go/no-go: **conditional go for high-touch controlled pilots only; no-go for paid design partner and broader hosted beta until Phase 10 blockers are closed.**

## Findings

| ID         | Severity | Label                       | Finding                                                                                    | Evidence                                                                                       | Recommendation                                                                         |
| ---------- | -------- | --------------------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| OPS-P9-001 | High     | Paid design partner blocker | Docker stack smoke was not run locally because Docker daemon was unavailable.              | `docker compose -f docker-compose.beta-smoke.yml config --quiet` passed; `docker info` failed. | Run `scripts/docker-stack-smoke.sh` in CI or a known Docker host and archive evidence. |
| OPS-P9-002 | High     | Paid design partner blocker | Hosted beta smoke exists but was not run against a real hosted environment in this review. | `scripts/smoke-hosted-beta.sh`, `.github/workflows/hosted-beta-smoke.yml`.                     | Require hosted smoke for every pilot environment.                                      |
| OPS-P9-003 | High     | Broader beta blocker        | Alerting is documented but not verified as live production monitoring.                     | `docs/alerts-and-observability.md`, `apps/api/src/lib/metrics.ts`.                             | Wire dashboards/alerts to an actual backend and perform a drill.                       |
| OPS-P9-004 | High     | Paid design partner blocker | Retention execution has unclear hosted RLS/role behavior.                                  | `scripts/retention-dry-run.mjs`, `docs/data-retention.md`, `docs/operations.md`.               | Fix retention role/context and env var naming before paid pilots.                      |
| OPS-P9-005 | Medium   | Broader beta blocker        | Worker has no HTTP readiness endpoint.                                                     | `apps/worker/src/main.ts`; Docker smoke checks logs instead.                                   | Add or document a stronger worker health signal before broader beta.                   |
| OPS-P9-006 | Medium   | Public beta blocker         | Webhook replay protection appears process-local.                                           | `apps/webhook` implementation and tests.                                                       | Use durable replay storage before multi-replica public beta.                           |

## Hosted Deployment Docs

Status: good beta baseline.

Evidence:

- `docs/hosted-beta-deployment.md` covers required environment, fail-closed behavior, migration, health checks, logs, and rollback.
- `scripts/deployment-preflight.mjs` checks key environment safety conditions.

Gaps:

- Hosted smoke evidence is not yet attached to actual environments.
- Some warnings, such as webhook secret configuration depending on service enablement, require operator judgment.

## Environment Validation

Status: good direction.

Evidence:

- Production startup requires persistence, auth mode, API/Web URLs, and non-default token hash secret.
- Redis behavior is fail-closed in production/hosted Redis mode.
- Deployment preflight checks database URL separation and token secret strength.

Recommendation:

- Make preflight output a required artifact before each pilot deployment.

## Production Fail-Closed Behavior

Status: mostly strong.

Evidence:

- Missing persistence fails closed outside local/test.
- Unsafe auth configuration fails closed.
- Non-default token hash secret is required.
- Webhook secret is required in production when webhook service is enabled.

Gap:

- Global API error handler should avoid returning raw internal messages in production.

## Readiness Endpoints

Status: partial.

Evidence:

- API exposes `/health` and `/ready`.
- Metrics endpoint is protected.
- Web and webhook have smoke coverage.

Gap:

- Worker readiness is inferred from process/logs.

Recommendation:

- Add an explicit worker readiness signal or document queue-level health checks.

## Metrics

Status: beta scaffolding.

Evidence:

- `apps/api/src/lib/metrics.ts` exposes Prometheus-style counters with safe labels.
- Metrics include upload rejection, auth failures, rate limits, and route-level counts.

Gaps:

- Metrics are in-memory.
- No production dashboard or alert backend was verified.

Recommendation:

- Wire these metrics into a hosted monitoring backend and add alert ownership.

## Alerting Docs

Status: good draft, not operational proof.

Evidence:

- `docs/alerts-and-observability.md` describes suggested alerts.

Missing alerts:

- High upload rejection spike.
- Unknown token validation spike.
- Slack send failure spike.
- Retention execution failure or no-op anomaly.
- RLS/DB permission failure spike.
- Hosted smoke failure.
- Worker stalled queue.

## Rate Limiting and Redis

Status: strong for hosted beta if Redis is present.

Evidence:

- `apps/api/src/lib/rate-limit.ts` supports Redis-backed limits.
- Production/hosted Redis failures fail closed.
- Rate-limit keys are hashed.
- Auth, uploads, token operations, Slack send, and unknown token validation are protected.

Recommendation:

- Add production alerting for rate-limit spikes before broader beta.

## Database Migration and Rollback Runbooks

Status: acceptable beta baseline.

Evidence:

- Hosted deployment docs and rollback docs exist.
- Release-candidate workflow includes migration-related checks.

Gaps:

- Backup/restore procedure was not executed.
- Migration rollback timing and ownership are not yet drilled.

Recommendation:

- Run a staging restore and migration rollback drill before paid design partners.

## Retention Jobs

Status: blocker.

Evidence:

- Dry-run and explicit confirmation mode exist.
- Execution uses direct Prisma access and has env var naming drift.

Recommendation:

- Treat retention as a Phase 10 blocker with a hosted-like integration test.

## Slack Send Operational Behavior

Status: acceptable for controlled beta.

Evidence:

- Slack send is disabled unless configured.
- Admin-only send is rate-limited and audited.
- Mock sender tests were included in selected local test run.

Gaps:

- Disable/unsubscribe path should be clearer.
- Real Slack send was not run and should not be run in review.

## Worker and Webhook Readiness

Worker status: partial. It starts queues but lacks an explicit readiness endpoint.

Webhook status: acceptable for controlled beta. Signature tests passed, and production secret fail-closed behavior exists.

Recommendation:

- Add durable webhook replay protection before multi-replica public beta.

## Docker Stack Smoke

Status: config valid, runtime unverified locally.

Evidence:

- `docker-compose.beta-smoke.yml` config validation passed.
- `scripts/docker-stack-smoke.sh` exists.
- Docker daemon was unavailable, so runtime smoke could not run.

Recommendation:

- Run Docker stack smoke in CI or a known Docker host before paid design partners.

## Incident Response Gaps

- No verified on-call/owner mapping for production alerts.
- No incident severity matrix was verified.
- No tabletop or drill evidence.
- No evidence of backup restore drill.
- No evidence of hosted smoke scheduled after deploys.
