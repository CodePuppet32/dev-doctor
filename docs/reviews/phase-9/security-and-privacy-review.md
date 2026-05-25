# Phase 9 Security and Privacy Review

## Summary

DevDoctor remains aligned with its local-first and privacy-first architecture. The review found no SaaS command channel, no remote shell execution, no automatic fix PR flow, and no individual developer ranking surface. Upload policy is server-owned and materially stronger than a client-trust model.

Security posture is acceptable for controlled design partner pilots only if pilots are manually supported and hosted smoke is run per environment. Paid and broader hosted beta are blocked by runtime proof gaps, retention/RLS ambiguity, raw production error leakage, and incomplete alerting.

## Findings

| ID         | Severity | Label                                             | Finding                                                                                            | Evidence                                                                                                                                                                                           | Recommendation                                                                                                                                                   |
| ---------- | -------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SEC-P9-001 | High     | Paid design partner blocker, broader beta blocker | Unhandled API errors can expose raw `error.message` responses in production.                       | `apps/api/src/app.ts` global error handler returns `error.message` for 500-class errors.                                                                                                           | Return generic production errors, retain full messages only in structured logs/audit, and add a regression test.                                                 |
| SEC-P9-002 | High     | Paid design partner blocker, broader beta blocker | Retention execute path is not clearly safe under non-owner RLS runtime.                            | `scripts/retention-dry-run.mjs` uses direct Prisma calls without `app.current_org_id` or `app.service_context`; docs use both `DEVDOCTOR_RETENTION_DAYS` and `DEVDOCTOR_CHECK_RUN_RETENTION_DAYS`. | Make retention role/context explicit, test dry-run and execute against non-owner hosted-like DB, and align the env var name.                                     |
| SEC-P9-003 | Medium   | Public beta blocker                               | RLS service bypass depends on an app-set custom session variable.                                  | `prisma/migrations/0006_phase8_tenant_rls/migration.sql` defines `app.is_service_context`; `apps/api/src/lib/store.ts` sets it for service queries.                                                | Treat SQL injection as a tenant-boundary critical risk, minimize raw SQL, and consider DB-level restrictions or separate service role design before public beta. |
| SEC-P9-004 | Medium   | Public beta blocker                               | CLI token storage limitations remain acceptable for beta but not public self-serve.                | CLI login/device-flow docs describe local token storage limitations; no OS keychain enforcement was verified.                                                                                      | Keep documented for pilots; before public beta, add platform secure storage or explicit hardening guidance.                                                      |
| SEC-P9-005 | Medium   | Broader beta blocker                              | Metrics and alerting are implemented as beta scaffolding, not verified production monitoring.      | `apps/api/src/lib/metrics.ts`, `docs/alerts-and-observability.md`; no live hosted dashboard or pager wiring verified.                                                                              | Wire production dashboards and alert routes, then run an incident drill.                                                                                         |
| SEC-P9-006 | Low      | Later improvement                                 | Invite-code browser auth is appropriate for controlled beta but not a long-term public auth model. | `apps/api/src/modules/auth/routes.ts`, `apps/web/app/api/beta-login/route.ts`.                                                                                                                     | Keep invite-only for pilots; defer OIDC/commercial auth to a later phase.                                                                                        |
| SEC-P9-007 | Low      | Later improvement                                 | Slack send disable/unsubscribe path is mostly operational, not productized.                        | `apps/api/src/modules/slack/routes.ts`, `docs/slack-digest.md`.                                                                                                                                    | Document exact disable procedure and add org-level settings before broader beta.                                                                                 |

## Area Review

### Upload Privacy

Status: strong for controlled pilots.

Evidence:

- Upload policy is API-owned in `apps/api/src/modules/check-runs/routes.ts`.
- Strict policy disables `raw_output`, `sensitive_key_name`, `local_machine_metadata`, and `developer_identifier`.
- Forbidden evidence patterns reject token-like keys, DSNs, and likely secrets before persistence.
- Rejected uploads increment metrics and audit events.
- Dashboard reads project/run aggregates through authorization-checked routes.

Remaining risk:

- Large real-world payloads and unusual provider evidence need more golden tests before public beta.
- The public docs should keep exact metadata visible, including branch, commit, OS, and architecture when uploaded.

### Evidence Filtering

Status: acceptable for beta.

Evidence:

- Evidence schema contains sensitivity and kind fields.
- API rejects blocked evidence kinds before storing check runs.
- The client cannot opt into raw output when server policy denies it.

Recommendation:

- Add regression tests for DSN variants, cloud keys, private registry URLs, `.env` values, and nested JSON evidence.

### Server-Owned Telemetry Policy

Status: strong.

Evidence:

- Upload route resolves policy from server-side organization/project state.
- CLI-provided payload settings are not final authority.

Recommendation:

- Keep this invariant documented as a release blocker for future upload features.

### Token Security and Project Token Lifecycle

Status: strong for controlled pilots.

Evidence:

- `apps/api/src/lib/token-secret.ts` requires non-default `TOKEN_HASH_SECRET` outside local/test.
- `apps/api/src/plugins/auth-context.ts` hashes bearer tokens and checks project, org, revoked, and expiry state.
- `apps/api/src/modules/projects/routes.ts` allows token creation/list/delete only through user actors with manage-token permission.
- Token list responses do not expose full token values.
- Audit logs store token use/revocation metadata, not full tokens.

Remaining risk:

- Token hash secret rotation is not a complete operational procedure yet.

### CLI Token Storage

Status: acceptable for pilot, not public beta.

Risk:

- Local token storage limitations are a known tradeoff. This is reasonable while pilots are high-touch and scoped, but public self-serve should use platform secure storage or make the local risk much more explicit.

### Device Login

Status: acceptable for controlled beta.

Evidence:

- Device-code endpoints are rate-limited.
- Device token hashes are stored rather than raw device tokens.
- Beta login and CLI session flows are audited.

Recommendation:

- Add negative tests for repeated failed device polling and expired device codes if not already covered in CI.

### Beta Browser Auth

Status: acceptable for controlled beta.

Evidence:

- Same-origin proxy routes validate Origin.
- Production cookies are httpOnly, sameSite, and secure.
- Shared invite authentication is role-scoped and blocks elevated roles.

Limitation:

- This should not be marketed as enterprise auth or public self-serve auth.

### Slack Digest Privacy

Status: acceptable for controlled pilots.

Evidence:

- Send is admin/owner gated.
- Delivery is explicitly disabled unless configured.
- Digest content is aggregate project/top-failure data.
- No developer names, machine IDs, raw evidence, env values, DSNs, or tokens were found in digest generation.

Recommendation:

- Add an explicit org disable/unsubscribe workflow before broader beta.

### GitHub Action Privacy

Status: strong.

Evidence:

- `actions/devdoctor-check/action.yml` runs the CLI in the GitHub Actions runner.
- Default upload is false.
- Optional upload requires a project token secret.
- The action does not receive commands from SaaS.

Recommendation:

- Add a privacy smoke test that proves the dashboard link appears only when upload is enabled.

### Audit Logs

Status: acceptable for beta.

Evidence:

- Upload, token, Slack, and auth events are audited.
- Audit routes are admin scoped.

Risk:

- Retention script behavior for audit entries needs role/context proof before paid use.

### No-Remote-Execution Guarantee

Status: intact.

Evidence:

- No SaaS command channel was found.
- GitHub Action is runner-local.
- Slack send does not trigger checks.
- Dashboard routes manage display, auth, project tokens, and Slack actions, not local command execution.

Recommendation:

- Keep "no remote execution" as an explicit invariant in Phase 10 acceptance criteria.

### `.devdoctor.yml` Trust Boundary and Command Consent

Status: intact.

Evidence:

- Repo-defined commands remain local provider inputs and require consent.
- Fix plans remain dry-run-first and risk-classified.

Recommendation:

- Add real-repo fixture tests for unsafe repo-defined command examples before public beta.

### Hosted Webhook Security

Status: acceptable for controlled beta.

Evidence:

- Webhook service fails closed on missing GitHub secret in production.
- Signature tests passed locally.

Risk:

- Replay cache appears process-local. Multi-replica webhook deployments should use durable replay protection before broader beta.

### Retention Deletion Safety

Status: blocker for paid hosted use.

Evidence:

- Retention script supports dry-run-first and confirmation-gated execute.
- Direct Prisma access and env var drift make hosted role/RLS behavior unclear.

Recommendation:

- Treat retention safety as a Phase 10 blocker. Prove dry-run and execute in a hosted-like non-owner database with audit evidence.

## Phase 10A Remediation Status

This section records remediation without deleting the original Phase 9 findings.

| Finding    | Phase 10A status                    | Evidence                                                                                                                       | Remaining condition                                                                                     |
| ---------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| SEC-P9-001 | Closed by local tests               | Global API error handling now maps production errors to stable safe responses with request IDs; tests cover Prisma-like, Zod, upload, Slack, retention, and readiness failures. | Keep these tests in release-candidate CI.                                                               |
| SEC-P9-002 | Mitigated, live DB proof pending    | Retention now validates org scope, uses `app.current_org_id` per org, limits `app.service_context` to org discovery, preserves audit logs, and audits dry-run/execute. | Run the Postgres/RLS integration lane against a live non-owner database before paid launch.              |
| SEC-P9-003 | Still deferred for public beta      | Phase 10A narrowed and tested service-context usage for retention, but did not redesign the DB role model.                     | Revisit service-role hardening before public beta.                                                      |
| SEC-P9-005 | Mitigated, live route proof pending | Alert notifier, thresholded operational events, redaction, and `scripts/send-test-alert.mjs` were added.                       | Configure a real operational webhook for the design-partner environment and verify receipt.              |
| Audit logs | Mitigated                           | Retention execution now emits audit events and does not delete audit logs.                                                     | Confirm audit read isolation in the live Postgres/RLS lane.                                             |
| Slack      | Mitigated                           | Slack digest remains aggregate-only; send failure alerting and org-scoped digest regressions were added.                       | Keep real Slack sends opt-in and limited to explicit test webhook or partner-approved production config. |

Security recommendation after Phase 10A: first paid design-partner pilot can proceed only as a conditional gate after hosted smoke, Docker runtime smoke, and live Postgres/RLS evidence are captured. Broader hosted and public beta remain no-go.
