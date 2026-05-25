# Architecture Risk Register

Review date: 2026-05-18

Severity values: `critical`, `high`, `medium`, `low`.

| Risk ID | Area                          | Description                                                                                                                            | Likelihood | Impact    | Severity | Owner Suggestion | Mitigation                                                                            | Phase To Address | Status |
| ------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------- | -------- | ---------------- | ------------------------------------------------------------------------------------- | ---------------- | ------ |
| R-001   | Upload privacy                | API accepts client-supplied `orgPolicy.telemetry`, allowing a token holder to opt into raw output or sensitive key names.              | medium     | very high | critical | API/security     | Remove request-body policy, load server-owned org policy, add rejection tests.        | Phase 6          | open   |
| R-002   | Persistence                   | API falls back to memory store when `DATABASE_URL` is absent outside tests.                                                            | medium     | very high | critical | API/platform     | Fail closed in production/hosted modes; require explicit local memory mode.           | Phase 6          | open   |
| R-003   | Token security                | Token HMAC uses a built-in default secret.                                                                                             | medium     | very high | critical | API/security     | Require `TOKEN_HASH_SECRET` outside test/local; add startup assertion.                | Phase 6          | open   |
| R-004   | Dashboard auth                | Project token UI calls API directly from browser instead of same-origin session proxy.                                                 | high       | high      | high     | Web              | Use `/api/orgs/.../tokens` proxy routes and test cookie forwarding.                   | Phase 6          | open   |
| R-005   | Release packaging             | GoReleaser archive references missing `docs/cli-distribution.md`.                                                                      | high       | high      | high     | Release          | Add distribution doc or remove archive reference; run release dry-run.                | Phase 6          | open   |
| R-006   | Browser beta auth             | Shared invite code can create org membership and defaults to `maintainer`.                                                             | medium     | high      | high     | API/product      | Bind invites to email/org, reduce default role, audit failures.                       | Phase 6          | open   |
| R-007   | Dashboard testing             | Web package allows no tests, leaving auth/token/filter regressions invisible.                                                          | high       | high      | high     | Web/QA           | Add Vitest/route tests for login, apiGet, token manager, filters, empty states.       | Phase 6          | open   |
| R-008   | CI trust                      | Release dry-run is manual and Docker image smoke is not required.                                                                      | medium     | high      | high     | DevEx/release    | Add required release/image smoke before beta tags or release candidates.              | Phase 6          | open   |
| R-009   | RLS enforcement               | RLS is enabled in migrations but no policies enforce org scope; app checks are the real boundary.                                      | medium     | high      | high     | API/data         | Keep app checks for beta, add RLS policy implementation and non-owner DB tests.       | Phase 7          | open   |
| R-010   | Rate limiting                 | Rate limit buckets are in-memory and not shared across replicas.                                                                       | high       | medium    | medium   | API/platform     | Use Redis or edge rate limits for hosted beta.                                        | Phase 6/7        | open   |
| R-011   | Consent schema drift          | TypeScript schema accepts `every_run`/`never`; Go consent model does not define them.                                                  | medium     | medium    | medium   | CLI/config       | Align enums and add cross-language config tests.                                      | Phase 6          | open   |
| R-012   | Command execution future risk | Consent policy exists, but no full execution engine exists beyond safe env copy; future wiring could bypass policy if not centralized. | medium     | high      | medium   | CLI              | Keep execution centralized behind `ConsentPolicy`; add tests before adding execution. | Phase 7          | open   |
| R-013   | Upload metadata expectations  | Branch, short commit, OS, and arch are uploaded, but docs may not fully enumerate them.                                                | medium     | medium    | medium   | CLI/docs         | Document uploadable metadata and add payload golden tests.                            | Phase 6          | open   |
| R-014   | Dashboard privacy drift       | Product copy avoids surveillance, but future time-to-green or user/machine dimensions could drift into individual tracking.            | medium     | high      | medium   | Product/security | Require privacy review for any developer/user/machine-level dashboard dimensions.     | Phase 7          | open   |
| R-015   | Webhook security              | GitHub webhook secret defaults to `devdoctor-local`; Stripe webhook is deferred and accepts requests.                                  | medium     | medium    | medium   | Webhook/security | Fail closed without secrets in hosted mode; keep Stripe disabled until verified.      | Phase 7          | open   |
| R-016   | Worker readiness              | Worker queues are scaffolds and no health/readiness/close lifecycle is exposed.                                                        | medium     | medium    | medium   | Worker/platform  | Add readiness, graceful shutdown, queue error handling before enabling integrations.  | Phase 7          | open   |
| R-017   | Migration rollback            | No rollback or forward-fix policy is documented.                                                                                       | medium     | high      | high     | Data/release     | Add migration release/rollback runbook and backup/restore procedure.                  | Phase 6          | open   |
| R-018   | Hosted deployment             | No complete hosted beta deployment guide was found.                                                                                    | high       | high      | high     | Platform/docs    | Document env vars, secrets, migrations, TLS, cookies, healthchecks, rollback.         | Phase 6          | open   |
| R-019   | CLI install path              | CLI install/distribution docs are missing; local build script is developer-oriented.                                                   | high       | medium    | high     | Release/docs     | Add install docs for macOS/Linux/Windows with checksum verification.                  | Phase 6          | open   |
| R-020   | Cross-platform confidence     | CI smoke executes on Linux only; Windows/macOS artifacts are built but not executed.                                                   | medium     | medium    | medium   | CLI/QA           | Add matrix smoke for macOS and Windows before wider distribution.                     | Phase 7          | open   |
| R-021   | Demo token                    | Seed uses deterministic demo project token.                                                                                            | medium     | medium    | medium   | Product/docs     | Keep demo-only, clearly label, and avoid hosted defaults.                             | Phase 6          | open   |
| R-022   | Audit completeness            | Audit logs cover key events but not all failures/admin mutations.                                                                      | medium     | medium    | medium   | API/security     | Add failed beta login, org/project creation, membership mutation audit events.        | Phase 6          | open   |
| R-023   | Data volume                   | Check results store JSON evidence and result rows without retention cleanup.                                                           | medium     | medium    | medium   | Data/platform    | Add retention job after beta patterns are known; add volume tests.                    | Phase 7          | open   |
| R-024   | Browser CSRF                  | Token proxy routes check `Origin`, but logout and beta login need explicit CSRF test coverage.                                         | medium     | medium    | medium   | Web/security     | Add route tests and document CSRF policy.                                             | Phase 6          | open   |
| R-025   | Error leakage                 | Global error handler returns `error.message`, including validation details.                                                            | medium     | low       | low      | API              | Keep request IDs; sanitize production error messages if needed.                       | Phase 7          | open   |
| R-026   | Rule pack trust               | Signature verification is deferred; third-party/org-policy rule packs should not be active until signing policy exists.                | low        | high      | medium   | CLI/security     | Keep third-party rule packs disabled/deferred; add signed manifest design later.      | Phase 7          | open   |
| R-027   | API OpenAPI contract          | `/openapi.json` is a stub.                                                                                                             | high       | low       | low      | API/docs         | Generate or document API contract before external integrators.                        | Phase 7          | open   |
| R-028   | Product polish                | Dashboard shows raw org/project IDs and some mojibaked separators in run detail/result list.                                           | high       | low       | low      | Web/product      | Polish labels, encode text correctly, add visual QA.                                  | Phase 6/7        | open   |

## Phase 7A Remediation Status

Status date: 2026-05-19.

The original register is preserved above. Phase 7A closed the controlled-beta
blockers without changing provider architecture or adding new product surface.

| Risk ID | Phase 7A Status | Evidence                                                                                                                                                                                             |
| ------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R-001   | closed          | Server ingestion ignores client `orgPolicy`; strict telemetry defaults reject raw output, blocked evidence, sensitive key names, DSNs, and token-like values. Tests: `apps/api/test/api.test.ts`.    |
| R-002   | closed          | Production/hosted/persistence-required API startup cannot use memory storage without explicit non-production local mode. Readiness reports persistence failures. Tests: `apps/api/test/api.test.ts`. |
| R-003   | closed          | `TOKEN_HASH_SECRET` is required outside test and default secrets are rejected in production/hosted startup. Tests: `apps/api/test/api.test.ts`.                                                      |
| R-004   | closed          | Dashboard project-token UI uses same-origin Next proxy routes with httpOnly session forwarding and Origin checks. Tests: `apps/web/test/routes.test.ts`, `apps/web/test/dashboard.test.tsx`.         |
| R-005   | mitigated       | `docs/cli-distribution.md` exists and is included by GoReleaser. Local release dry-run is blocked only by missing Go on this workstation; CI remains the Go lane.                                    |
| R-006   | closed          | Env invite auth now requires explicit org and role, defaults away from maintainer, gates elevated roles, rate-limits failures, and audits failed/successful attempts without invite code values.     |
| R-007   | closed          | Web Vitest/RTL coverage now exercises login, session proxying, token manager, filters, empty states, privacy notice, and stack filter links.                                                         |
| R-011   | closed          | Go and TypeScript consent modes both support the same valid values, reject unknown values, and treat `never`/repo command consent fail-closed. Tests cover both sides.                               |
| R-015   | closed          | Hosted webhook startup fails closed without a non-local GitHub secret when enabled; Stripe webhook returns disabled until verification exists. Tests: `apps/webhook/test/github-signature.test.ts`.  |
| R-017   | closed          | `docs/migration-runbook.md` and `docs/rollback-runbook.md` document backups, migrate deploy, forward-fix, restore, rollback, and token-secret rotation.                                              |
| R-018   | closed          | `docs/hosted-beta-deployment.md` documents services, env/secrets, TLS/cookies, migrations, readiness, logs, and generic deployment steps.                                                            |
| R-019   | closed          | `docs/cli-distribution.md` covers OS/arch, checksums, macOS/Linux/Windows install, source install, uninstall, upgrade, version, doctor, no auto-update, and provenance roadmap.                      |
| R-022   | mitigated       | Audit events added for failed/successful beta login, org/project creation, membership upsert, token operations, failed token auth, forbidden access, upload, and development auth.                   |
| R-024   | closed          | Mutating dashboard routes use sameSite=lax cookies plus Origin checks; route tests cover valid and rejected mutations.                                                                               |

Deferred controlled-beta risks remain open: R-008, R-009, R-010, R-012,
R-013, R-014, R-016, R-020, R-021, R-023, R-025, R-026, R-027, and R-028.
They do not block a small controlled pilot when deployments use the Phase 7A
fail-closed requirements and runbooks.

## Phase 7B Adoption Status

Status date: 2026-05-24.

| Risk ID | Phase 7B Status | Evidence                                                                                                                                                    |
| ------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R-008   | mitigated       | `release-dry-run.yml` now runs on beta branches/tags and `release-candidate.yml` adds GoReleaser dry-run plus Docker image build smoke.                     |
| R-009   | deferred        | Application-layer scoping remains the beta control. `docs/roadmap.md` records concrete Phase 8 RLS work with DB isolation tests before production reliance. |
| R-010   | deferred        | In-process limiter remains for local/test. Hosted deployments should use platform/edge limits until the API takes an intentional Redis dependency.          |
| R-014   | mitigated       | Slack digest preview and landing/dashboard copy are aggregate-only. Tests assert digest output excludes token-like/developer identifiers.                   |
| R-020   | mitigated       | `release-candidate.yml` runs CLI smoke on Linux, macOS, and Windows. Published archive execution remains Phase 8.                                           |
| R-023   | mitigated       | `scripts/retention-dry-run.mjs` reports old rows without deleting; delete mode remains deferred.                                                            |
| R-027   | mitigated       | `/openapi.json` now exposes a minimal beta endpoint contract. Full generated schemas remain Phase 8.                                                        |
| R-028   | mitigated       | Landing page, org-name switcher, pilot visual QA checklist, and mojibake search path added for beta demos.                                                  |

## Phase 8 Remediation Status

Status date: 2026-05-24.

| Risk ID | Phase 8 Status  | Evidence                                                                                                                                                                                       |
| ------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R-008   | mitigated       | Release workflows verify checksums and run Linux release-archive smoke; release-candidate still builds Docker images.                                                                          |
| R-009   | mitigated       | Migration `0006_phase8_tenant_rls` adds tenant RLS policies; Postgres integration creates a non-owner role and verifies cross-org denial. Owner-bypass remains a Phase 9 hosted-app-role risk. |
| R-010   | closed for beta | API rate limits support Redis and fail closed in production/hosted mode without Redis unless explicitly overridden.                                                                            |
| R-014   | mitigated       | Slack send remains aggregate-only and opt-in; tests assert digest output excludes token-like and developer/machine identifiers.                                                                |
| R-020   | mitigated       | CI includes Ubuntu/macOS/Windows CLI smoke; release workflows execute the Linux archive. Published cross-OS archive execution after download remains Phase 9.                                  |
| R-023   | mitigated       | Retention execute mode exists with typed confirmation and audit events; audit-log deletion remains intentionally out of scope.                                                                 |
| R-027   | closed for beta | `/openapi.json` is now a maintained beta contract covering supported routes and excluding deferred product surfaces.                                                                           |

Public/paid launch still requires signed/provenance-backed artifacts, non-owner
hosted DB role rollout, real pilot feedback, and operational metrics/alerts.

## Phase 9 Pilot-Proof Status

Status date: 2026-05-24.

| Risk ID                | Phase 9 Status            | Evidence                                                                                                                                                                                                               |
| ---------------------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R-009                  | mitigated for hosted beta | Runtime store sets `app.current_org_id` for tenant operations, uses explicit service context for auth lookups, rejects detectable owner/admin `DATABASE_URL`, and adds hosted-like non-owner app integration coverage. |
| R-008                  | improved                  | Release-candidate workflow now generates GitHub artifact attestations from `dist/checksums.txt` on manual/tag runs.                                                                                                    |
| R-016                  | partial                   | Docker stack smoke starts worker with Redis and checks startup logs; worker still lacks a first-class HTTP readiness endpoint.                                                                                         |
| R-023                  | partial                   | Retention execute remains scoped and confirmed; production alerting docs now cover retention failures.                                                                                                                 |
| R-027                  | closed for beta           | API client tests assert client paths are in OpenAPI and deferred endpoints stay excluded.                                                                                                                              |
| New observability risk | mitigated for beta        | Safe `/metrics` endpoint and alerting docs cover upload rejection, auth, rate limits, Slack, readiness, and 5xx signals without sensitive labels.                                                                      |

Paid/public launch remains blocked until real hosted smoke evidence, real pilot
reports, and production alert wiring exist.
