# Security And Privacy Review

Review date: 2026-05-18

Scope: static review of CLI, API, dashboard, persistence, auth, token, upload, and release security surfaces. No source files were modified and no tests were run.

## Threat Model Summary

Primary assets:

- Developer machines and local repositories.
- `.devdoctor.yml` trust boundary.
- Project tokens and CLI/browser session tokens.
- Sanitized check-run evidence.
- Organization/project membership and dashboard data.
- Audit log integrity.
- Postgres tenant data.

Primary attackers:

- A malicious repository author who can commit `.devdoctor.yml`.
- A compromised project token.
- A beta invite-code recipient or leaked invite-code holder.
- A malicious or mistaken dashboard user.
- A network attacker against non-TLS local or hosted endpoints.
- A compromised webhook sender or replayed webhook delivery.
- A tenant attempting cross-org/project access.

Security goals:

- Never run SaaS-supplied commands on a developer machine.
- Never execute repo-defined commands without explicit local consent.
- Never upload secrets, DSNs, tokens, env values, raw output by default, or blocked evidence.
- Keep uploads optional and non-required for local checks.
- Scope project tokens to one org/project.
- Keep tenant data org-scoped.
- Avoid dashboard views that enable individual developer surveillance.

## Trust Boundaries

| Boundary                            | Current control                                                                   | Review assessment                                                  |
| ----------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Local CLI vs SaaS API               | API only ingests check runs; no command channel found.                            | Strong. Preserve this strictly.                                    |
| `.devdoctor.yml` vs local execution | Repo commands are planned as manual, not auto-applied.                            | Strong in current implementation.                                  |
| CLI evidence vs upload              | CLI filters through `coretelemetry.FilterUploadable`.                             | Good, but API must remain final authority.                         |
| Upload client vs API                | API validates sensitivity and token scope.                                        | Partially weak because payload can include `orgPolicy.telemetry`.  |
| Browser vs API                      | Next routes proxy some authenticated mutations; server reads use httpOnly cookie. | Incomplete because `ProjectTokenManager` still calls API directly. |
| Project token vs org data           | `canReadProject` and `canUploadCheckRun` bind token org/project.                  | Strong for checked routes.                                         |
| App auth vs Postgres tenant data    | Application-level org checks; RLS enabled but no concrete policies.               | Acceptable for local beta, not sufficient for hosted scale.        |

## `.devdoctor.yml` Trust Review

Strengths:

- CLI parsing uses strict top-level validation in `cli/internal/config/loader.go`.
- TypeScript config schema uses strict Zod objects in `packages/config-schema/src/schema.ts`.
- Command specs require either structured `argv` or explicit shell execution.
- Repo-defined commands are added to fix plans with `Manual: true` and `CanApply: false` in `cli/internal/runner/fix_planner.go`.

Concerns:

- Go validation does not validate `CommandConfig.Approval`; TypeScript accepts `every_run` and `never`, while Go `ConsentMode` does not define them. This is a contract drift risk.
- Healthcheck command specs in services are validated structurally, but the review did not find an execution path for arbitrary service healthcheck commands. Keep it that way unless a consent model is added.

Remediation:

- Align the approval enum across Go and TypeScript.
- Add a golden cross-language config test for a repo command with every supported consent value.
- Document that service healthcheck commands are config metadata until consent-aware execution exists.

## Command Execution And Consent Review

Strengths:

- `CommandSpec.Hash()` includes argv, shell flag, script, cwd, env, timeout, network, source, risk, and consent.
- `ConsentPolicy.RequiredConsent()` forces shell commands to `always`, plugin commands to `manual_only`, destructive risks to `typed`, and network/install to first-run consent.
- Package install and Docker Compose start fixers are plans only, with `Manual: true` and `CanApply: false`.
- `engine.ApplySafeFixes()` only applies `env_file.create_from_example`, and only when the target does not exist.

Concerns:

- Consent store is currently in-memory. Persistent consent may not be required for beta, but the docs should avoid implying durable consent if it is not implemented.
- There is no typed-confirmation execution path yet. That is safer than a partial destructive executor, but docs should be clear that destructive actions are not supported yet.
- `ConsentPolicy.RequiredConsent()` returns arbitrary `command.Consent` if non-empty and not otherwise matched. If Go ever wires execution to repo config, unknown consent values should fail closed.

Remediation:

- Reject unknown consent modes in Go validation.
- Add tests proving repo-defined `approval: never` or `approval: every_run` cannot accidentally become auto-approved.
- Keep all install, service start, migration, and repo commands as manual plans until an execution UX is explicitly designed and tested.

## Token Storage Review

API:

- Project tokens and CLI sessions are generated with random bytes and stored as HMAC-SHA-256 hashes.
- Prefix and last-four are stored for display and audit metadata.
- Revoked and expired tokens are rejected in `apps/api/src/plugins/auth-context.ts`.

CLI:

- CLI session token is stored in `auth.json` under `os.UserConfigDir()`.
- File writes use `0600` on POSIX.
- Windows uses default filesystem ACLs; no DPAPI/keychain abstraction exists yet.

Critical concern:

- `apps/api/src/lib/token-security.ts` has `DEFAULT_HASH_SECRET = "devdoctor-local-beta-token-hash-secret"`. Hosted beta must not boot with this default.

Remediation:

- Require `TOKEN_HASH_SECRET` outside test/local development.
- Add a startup check similar to `assertProductionAuthSafety()`.
- Document that changing `TOKEN_HASH_SECRET` revokes all sessions and project tokens.
- Add Windows token-store caveat or DPAPI/keychain issue for Phase 7.

## Project Token Lifecycle Review

Strengths:

- Generated project tokens use `ddp_`.
- Tokens are shown only on create response; list responses use sanitized metadata.
- Project tokens are bound to `org_id` and `project_id`.
- Revocation and expiration are enforced.
- Audit logs record token prefix, not full token.

Concerns:

- Default create scopes in the dashboard component include `check_run:write`, `project:read`, and `project:health:read`. That is reasonable for local beta but should be visible in UI and docs.
- No rotation endpoint exists; manual create/update/revoke flow is documented.
- Token creation can currently be driven by browser beta sessions that may come from a shared invite code.

Remediation:

- Keep default project token scope as narrow as possible for upload-only examples.
- Add tests for token creation from a browser session and for project token inability to manage other tokens.
- Add an audit assertion that full token material never appears in logs or responses after creation.

## Device Login Review

Strengths:

- Device code and user code are stored hashed.
- Device code expires.
- Polling has interval and rate-limit checks.
- Approval requires authenticated API context.
- Issued session tokens are stored hashed, expire, and can be revoked through logout.

Concerns:

- Local beta approval still depends on development auth or a logged-in actor. That is fine for local demos but not hosted beta.
- Browser beta login is separate and shared-invite based.
- CLI token file is plaintext bearer token in user config.

Remediation:

- For hosted beta, replace development approval with OAuth/OIDC or a controlled admin approval flow.
- Add tests for replaying consumed device codes.
- Add tests for wrong-user or wrong-org approval attempts.

## Evidence Sensitivity Review

Strengths:

- Sensitivity classes include `public_metadata`, `repo_metadata`, `local_machine_metadata`, `developer_identifier`, `sensitive_key_name`, `secret_value`, `raw_output`, and `blocked`.
- CLI upload filtering rejects secret-like values, raw output without policy, sensitive key names without policy, and local machine metadata without policy.
- API validation rejects `secret_value`, `blocked`, DSNs, and token-like values.
- Home paths are redacted in string evidence values.

Critical concern:

- API ingestion reads telemetry policy from `payload.orgPolicy?.telemetry`. A client with a valid project token can set `allowRawOutput: true` or `allowSensitiveKeyNames: true` in the upload payload. Org telemetry policy must be server-owned.

Remediation:

- Remove request-body `orgPolicy` from `checkRunSchema`.
- Load org policy from persistence, or keep fixed beta defaults.
- Add API tests proving client-supplied policy cannot enable `raw_output` or `sensitive_key_name`.
- Treat `raw_output` as rejected for beta unless there is a written org-admin policy and retention review.

## Upload Privacy Review

Strengths:

- Upload is disabled by default.
- `--no-upload` wins.
- `DEVDOCTOR_PROJECT_TOKEN` takes precedence over CLI session.
- Upload payload carries structured provider, capability, stack, summary, and evidence data rather than raw logs.
- Upload failure only fails the CLI when upload was explicitly requested with `--upload`.

Concerns:

- `cli/internal/upload/upload.go` includes branch and short commit SHA when run from a Git repo. This is probably acceptable repo metadata, but docs should call it out.
- Local machine metadata can be uploaded if config enables it. This should stay off by default and be visible in UI/docs.
- API accepts client-supplied `orgPolicy` as described above.

Remediation:

- Add a payload contract test that asserts default upload excludes `raw_output`, `secret_value`, `blocked`, home paths, env values, DSNs, and tokens.
- Add docs listing branch/commit/os/arch as uploadable metadata.

## Dashboard Privacy Review

Strengths:

- Dashboard copy emphasizes aggregate setup health.
- No named developer activity view was found.
- Run detail displays evidence keys/sensitivity, not raw values.

Concerns:

- The dashboard uses project/org IDs heavily in visible copy; fine for beta, but not polished for pilot teams.
- `ProjectTokenManager` currently calls direct API endpoints from the browser. This is both a functionality and security boundary problem because it bypasses the server proxy that can attach the httpOnly session token.
- Some UI text appears mojibaked in run detail/result list, which reduces demo quality.

Remediation:

- Use Next proxy routes for token list/create/revoke.
- Add web tests for unauthenticated, viewer, maintainer, and admin dashboard paths.
- Add an explicit "no individual developer telemetry" privacy smoke test or visual QA checklist.

## Tenant Isolation Review

Strengths:

- API routes are org/project path-scoped.
- `canReadProject()` and `canUploadCheckRun()` bind project tokens to exact org/project.
- Postgres integration tests include cross-org rejection.
- Prisma schema includes `org_id` across tenant-owned tables.

Concerns:

- User membership is org-wide; there is no per-project membership. That is acceptable for beta if documented.
- RLS is enabled but no policies are installed. Application-level checks are the actual control.
- `createDefaultStore()` can fall back to memory store without `DATABASE_URL`, which undermines hosted data guarantees.

Remediation:

- Fail closed on missing database in production.
- Add negative tests for every tenant-owned route, including audit logs and project token routes.
- Phase 7 should add concrete RLS policies and test with a non-owner DB role.

## Audit Log Review

Strengths:

- Audit log model includes org, optional project, actor type/id, auth method, action, target, metadata, request ID, and timestamp.
- API records token creation/revocation, uploads, forbidden access, login/logout, device approval, and auth failures.
- Dashboard has an audit log display route for admins.

Concerns:

- Audit logging is not complete for all admin mutations and failed beta login attempts.
- `device/start` audit only happens when `DEVDOCTOR_AUDIT_DEVICE_START_ORG_ID` is configured.
- No retention or export story exists yet.

Remediation:

- Audit failed beta login attempts without storing the invite code.
- Audit project/org creation and membership changes.
- Add audit log tests that assert no full token or evidence appears in metadata.

## Specific Vulnerabilities Or Concerns

| ID      | Severity | Concern                                                   | Evidence                                                                         | Recommended fix                                                    |
| ------- | -------- | --------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| SEC-001 | critical | Client-controlled telemetry policy can permit raw output. | `apps/api/src/modules/check-runs/routes.ts` uses `payload.orgPolicy?.telemetry`. | Make policy server-owned and reject client policy fields.          |
| SEC-002 | critical | Default token hash secret.                                | `apps/api/src/lib/token-security.ts`.                                            | Require `TOKEN_HASH_SECRET` for hosted/prod.                       |
| SEC-003 | critical | API can use memory store without DB.                      | `apps/api/src/lib/store.ts`.                                                     | Fail closed when `NODE_ENV=production` and `DATABASE_URL` missing. |
| SEC-004 | high     | Dashboard token UI bypasses authenticated proxy.          | `apps/web/components/ProjectTokenManager.tsx`.                                   | Fetch same-origin `/api/orgs/.../tokens`.                          |
| SEC-005 | high     | Shared beta invite grants membership, default maintainer. | `/v1/auth/beta/login`.                                                           | Use allowlist/domain-bound invites and lower default role.         |
| SEC-006 | high     | GitHub webhook default secret.                            | `apps/webhook/src/github/receiver.ts` defaults to `devdoctor-local`.             | Fail closed without `WEBHOOK_GITHUB_SECRET` outside local/test.    |
| SEC-007 | medium   | RLS enabled but no policies.                              | `prisma/migrations/0001_init/migration.sql`.                                     | Add concrete RLS policy plan and tests.                            |
| SEC-008 | medium   | In-process rate limits only.                              | `apps/api/src/lib/rate-limit.ts`.                                                | Use Redis/edge rate limits for hosted beta.                        |
| SEC-009 | medium   | Go/TS consent enum drift.                                 | Go lacks `every_run`/`never`; TS accepts both.                                   | Align and test schema parity.                                      |
| SEC-010 | low      | CLI token store is plaintext bearer token.                | `cli/internal/auth/token_store.go`.                                              | Document beta limitation; add keychain/DPAPI later.                |

## Remediation Checklist

Beta blockers:

- [ ] Remove client-controlled telemetry policy from check-run ingestion.
- [ ] Require `TOKEN_HASH_SECRET` in hosted/prod modes.
- [ ] Fail startup when hosted/prod API lacks `DATABASE_URL`.
- [ ] Route dashboard project token operations through session-aware Next API routes.
- [ ] Add tests for raw-output rejection even when client tries to enable it.
- [ ] Add tests for dashboard token create/list/revoke with browser session.
- [ ] Add release docs or remove missing archive file reference.

High-value hardening:

- [ ] Replace shared beta invite code with allowlisted or per-user invites.
- [ ] Reduce default beta role to `viewer` or `developer`.
- [ ] Replace in-memory rate limits with Redis or edge rate limiting.
- [ ] Fail closed on missing webhook secrets in hosted/prod.
- [ ] Add audit coverage for failed login, org/project creation, and membership changes.
- [ ] Add RLS policy implementation plan and non-owner DB integration tests.
- [ ] Add keychain/DPAPI-backed CLI token storage as Phase 7 hardening.

## Phase 7A Remediation Status

Status date: 2026-05-19.

The findings above remain as historical review evidence. Phase 7A resolved the
controlled-beta blockers without adding new remote execution, marketplace, AI,
billing, Kubernetes, GitHub App, or Slack App surface.

| Finding                                            | Status    | Evidence                                                                                                                                                                                                                                                                 |
| -------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SEC-001 / R-001 client-controlled telemetry policy | closed    | API ingestion no longer accepts client-owned telemetry policy. Strict server defaults reject `raw_output`, `sensitive_key_name`, `secret_value`, `blocked`, local machine metadata, developer identifiers, DSN-like strings, token-like strings, and env-value patterns. |
| SEC-002 / R-003 default token hash secret          | closed    | API startup validates `TOKEN_HASH_SECRET`; production/hosted mode rejects missing or default values, while tests retain deterministic defaults.                                                                                                                          |
| SEC-003 / R-002 memory store fallback              | closed    | Store selection requires Prisma/Postgres in production, hosted beta, or persistence-required mode. Memory storage requires explicit non-production local mode.                                                                                                           |
| SEC-004 / R-004 dashboard token proxy              | closed    | Browser token operations call same-origin Next routes only; the proxy reads the httpOnly session cookie server-side and never exposes the session token to browser JavaScript.                                                                                           |
| SEC-005 / R-006 shared invite auth                 | closed    | Invite auth requires explicit configured org and role, rejects elevated roles unless explicitly enabled, rate-limits failed attempts, and audits successes/failures without logging invite code values.                                                                  |
| SEC-006 / R-015 webhook secret default             | closed    | GitHub webhook route is disabled unless enabled; hosted enabled mode requires a non-local secret. Stripe remains disabled until signature verification exists.                                                                                                           |
| SEC-009 / R-011 consent enum drift                 | closed    | Go and TypeScript consent schemas now align, reject unknown modes, and keep invalid repo commands from being auto-approved.                                                                                                                                              |
| R-022 audit gaps                                   | mitigated | Audit logging now covers beta login failure/success, organization/project creation, membership upsert, token creation/revocation/failure/upload, forbidden access, and development auth.                                                                                 |
| R-024 CSRF coverage                                | closed    | Dashboard beta login/logout/token mutations enforce same-origin Origin checks with httpOnly sameSite=lax cookies; web route tests cover accepted and rejected paths.                                                                                                     |

Validation evidence was added in `apps/api/test/api.test.ts`,
`apps/web/test/*.test.ts`, `apps/webhook/test/github-signature.test.ts`,
`packages/config-schema/test/schema.test.ts`, and Go CLI consent tests under
`cli/internal`.

Remaining controlled-beta risks are accepted with documented limits: app-level
org authorization remains the primary boundary until RLS policies are
implemented, rate limiting is still process-local, and data retention cleanup is
deferred until beta volume is known.

## Phase 8 Security And Privacy Status

Status date: 2026-05-24.

| Finding                          | Phase 8 Status      | Notes                                                                                                                                                                  |
| -------------------------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SEC-007 / RLS policies           | mitigated           | Concrete RLS policies and non-owner tests now exist. Hosted deployments still need a non-owner app DB role before treating RLS as fully active production enforcement. |
| SEC-008 / in-process rate limits | closed for beta     | Redis-backed limiter is implemented and required for hosted/production unless explicitly overridden. Keys hash request-specific material.                              |
| Slack digest privacy             | go for opt-in pilot | Send route remains aggregate-only, excludes forbidden fields, requires admin/owner, and audits delivery without storing webhook secrets.                               |
| Retention privacy                | go for beta         | Retention deletes check-run data only after typed confirmation and retains audit logs by default.                                                                      |
| Release artifact trust           | partial             | Checksums and artifact smoke exist; signing/provenance remains required before public distribution.                                                                    |

No Phase 8 changes introduce AI features, remote shell execution, SaaS-supplied
commands, automatic fix PRs, billing, enterprise SSO, marketplace, Kubernetes,
or individual developer analytics.

## Phase 9 Security And Privacy Status

Status date: 2026-05-24.

| Finding               | Phase 9 Status | Notes                                                                                                                                    |
| --------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Hosted DB owner usage | mitigated      | Runtime rejects detectable owner/admin DB URLs and matching migration/runtime URLs in production/hosted mode.                            |
| RLS runtime context   | mitigated      | Tenant-owned Prisma operations set `app.current_org_id`; token/session discovery uses explicit service context before app authorization. |
| Metrics privacy       | go for beta    | Metrics labels are aggregate enums only; tests assert secret/token material does not appear.                                             |
| Slack metrics         | go for beta    | Slack send failures increment safe counters without webhook URL labels.                                                                  |
| Pilot reports         | go             | Report helper does not inspect repos or upload; docs forbid secrets, raw output, user names, machine IDs, and private repo details.      |
| Paid pilot claims     | honest beta    | Manual invoicing/security docs state no Stripe, no enterprise SSO, no remote execution, and beta limitations.                            |

Remaining security risks before paid/public launch: hosted proof must be
captured, platform alerting must be wired, and artifact trust needs a final
attestation/signing decision.
