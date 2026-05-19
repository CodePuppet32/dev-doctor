# Phase 6 Stabilization Review

Review date: 2026-05-18

Scope: static review of the current working tree, including in-progress Phase 6 changes. No tests were run for this review because Phase 6 implementation is happening in parallel and the task is review-only.

## Executive Summary

DevDoctor's architecture is still coherent after Phases 1-5. The CLI remains local-first, provider-based checks are reasonably isolated, fix behavior is dry-run-first, and the API/dashboard path has a clear optional upload model. The strongest parts of the system are the explicit sensitivity taxonomy, the provider registry, scoped project tokens, and the Postgres integration lane now appearing in CI.

The beta risk is not that the architecture is wrong. The risk is that several production-readiness boundaries are still soft:

- Server-side privacy policy is partly client-controlled in check-run ingestion.
- Production can silently use the in-memory store when `DATABASE_URL` is absent.
- Token hashing has a built-in default secret.
- Dashboard token management has both server proxy routes and a client component that still calls the API directly.
- Release packaging references a missing distribution document.
- Browser beta auth is functional but still invite-code based and grants membership from one shared secret.

Recommended beta posture: do not call this beta-ready until the critical and high items in this document are closed and verified through CI.

## Current Architecture Assessment

The intended flow is visible and mostly consistent:

```text
CLI check/setup
  -> local provider checks
  -> dry-run fix plan
  -> optional sanitized upload
  -> Fastify API
  -> Postgres persistence
  -> dashboard aggregate health
```

Evidence from the repository:

- CLI commands live under `cli/internal/app/commands/`.
- Provider isolation is centered on `cli/internal/core/provider/provider.go` and `cli/internal/providers/builtin.go`.
- Consent/risk modeling is centered on `cli/internal/core/execution/command.go`, `cli/internal/core/execution/runner.go`, and `cli/internal/engine/result.go`.
- Upload filtering is centered on `cli/internal/core/telemetry/upload_filter.go` and `apps/api/src/modules/check-runs/routes.ts`.
- Auth and tenant checks are centered on `apps/api/src/plugins/auth-context.ts` and `apps/api/src/lib/authz.ts`.
- Prisma persistence is defined in `prisma/schema.prisma`.
- Dashboard pages use API-backed aggregate views under `apps/web/app/orgs/[orgId]/...`.

The design remains consistent with local-first and no-remote-execution principles. Checks execute local read-only probes such as `node --version`, `python --version`, `docker compose ps`, and filesystem reads. Fixers produce plans; only the `.env.example` copy path is currently automatically applied through `engine.ApplySafeFixes`, and only with `--yes`.

## What Is Strong

1. Local-first CLI remains intact. `check`, `setup`, and `fix` work from `.devdoctor.yml`; upload is optional and `--no-upload` wins.
2. Provider architecture is generic enough for future Go, Dev Containers, and more service providers.
3. Fix risk classes are explicit and include install, service start, destructive, manual-only, and unsupported classifications.
4. Repo-defined commands are represented as untrusted plans and are not automatically run.
5. Evidence has sensitivity classes, and both CLI and API contain rejection logic for forbidden evidence.
6. Project tokens are hashed at rest and scoped to org/project IDs.
7. Device login and browser beta login now share the same CLI session storage model on the API side.
8. Postgres integration testing has moved toward CI source of truth via `.github/workflows/ci.yml`.
9. Dashboard is framed around aggregate project health instead of developer surveillance.
10. Release metadata is being wired through `cli/internal/version/version.go` and GoReleaser ldflags.

## What Is Fragile

1. Ingestion privacy policy is partly supplied by the upload payload: `apps/api/src/modules/check-runs/routes.ts` reads `payload.orgPolicy?.telemetry`. That should be server-owned org policy, not a client override.
2. The API silently chooses memory storage when `DATABASE_URL` is missing outside tests (`apps/api/src/lib/store.ts`). That is unsafe for hosted beta.
3. `TOKEN_HASH_SECRET` falls back to `devdoctor-local-beta-token-hash-secret` (`apps/api/src/lib/token-security.ts`). A hosted beta must fail closed instead.
4. `ProjectTokenManager` calls the API directly from the browser without forwarding the httpOnly session cookie (`apps/web/components/ProjectTokenManager.tsx`), even though Next proxy routes exist.
5. Browser beta login grants org membership from a shared invite code and defaults to `maintainer` (`apps/api/src/modules/auth/routes.ts`). That is acceptable only for tightly controlled pilots.
6. GoReleaser archives include `docs/cli-distribution.md`, but that file is currently absent.
7. Dashboard tests are effectively absent; `apps/web/package.json` uses `vitest run --passWithNoTests`.
8. RLS is enabled in migrations, but no policies enforce `app.current_org_id`; tenant isolation is application-enforced for now.
9. CI is Linux-only. Windows and macOS packaging smoke coverage is only via GoReleaser artifact generation, not execution.
10. Worker and webhook are still scaffolds; they should not be presented as production-ready integrations.

## Top 10 Risks

| Rank | Severity | Risk                                                         | Evidence                                                                                       | Beta impact                                                                                               |
| ---: | -------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
|    1 | critical | Client can influence upload telemetry policy.                | `apps/api/src/modules/check-runs/routes.ts` accepts `orgPolicy.telemetry` from request body.   | A token holder can opt into raw output or sensitive key-name upload without server-side org policy.       |
|    2 | critical | Hosted API can run with memory store accidentally.           | `apps/api/src/lib/store.ts` falls back to `createMemoryStore()` when `DATABASE_URL` is absent. | Data loss, fake readiness, and audit/token state disappearing on restart.                                 |
|    3 | critical | Token hash secret has a default.                             | `apps/api/src/lib/token-security.ts` uses `DEFAULT_HASH_SECRET`.                               | If deployed unchanged, token hashes are less meaningful and token invalidation assumptions break.         |
|    4 | high     | Dashboard project token UI bypasses session-aware proxy.     | `ProjectTokenManager` fetches `tokenUrl()` directly from browser.                              | Token list/create/revoke fails unless API is in development auth or CORS/session assumptions are relaxed. |
|    5 | high     | Release dry run likely fails or ships incomplete archives.   | `.goreleaser.yml` includes missing `docs/cli-distribution.md`.                                 | CLI beta install instructions and archive contents are not ready.                                         |
|    6 | high     | Shared beta invite code creates memberships.                 | `/v1/auth/beta/login` upserts user membership and defaults role to `maintainer`.               | Invite leak grants broad beta access.                                                                     |
|    7 | high     | Dashboard has no meaningful tests.                           | `apps/web/package.json` uses `--passWithNoTests`.                                              | Auth, token UI, filters, and privacy display can regress unnoticed.                                       |
|    8 | medium   | Consent vocabulary drifts between Go and TypeScript schemas. | TS schema accepts `every_run` and `never`; Go consent constants do not.                        | Cross-language config validation can disagree.                                                            |
|    9 | medium   | RLS strategy is not enforced yet.                            | Migrations enable RLS but do not install policies.                                             | Application bugs can still cause tenant leakage.                                                          |
|   10 | medium   | Rate limiting is in-memory.                                  | `apps/api/src/lib/rate-limit.ts` stores buckets in a process map.                              | Limits reset on restart and do not work across replicas.                                                  |

## Top 10 Recommended Fixes

1. Move telemetry policy lookup server-side. Remove request-body `orgPolicy` control from ingestion; fetch org policy from persistence or keep beta defaults fixed. Add tests proving a project token cannot enable `raw_output`.
2. Fail closed in production when `DATABASE_URL` is missing. Keep memory store only for `NODE_ENV=test` or explicit local development.
3. Require `TOKEN_HASH_SECRET` in hosted/prod-like environments. Keep the default only for `NODE_ENV=test`.
4. Change `ProjectTokenManager` to call `/api/orgs/:orgId/projects/:projectId/tokens` so the httpOnly session cookie is proxied by Next.
5. Add `docs/cli-distribution.md` or remove it from `.goreleaser.yml`; then run `pnpm release:cli:dry-run`.
6. Reduce beta login default role to `viewer` or `developer`, bind invite codes to allowed org/email domains, and audit failed beta login attempts.
7. Add web tests for login, session cookie forwarding, token management, filters, empty states, and privacy notices.
8. Align consent enums across Go and TypeScript. Either add `every_run`/`never` support to Go with explicit semantics or remove them from the TS schema.
9. Document RLS as deferred and add a Phase 7 task for concrete policies plus integration tests under non-owner DB roles.
10. Replace in-memory rate limiting with Redis-backed rate limiting before hosted multi-instance beta.

## Recommended Order Of Work

1. Close privacy/security blockers: server-owned telemetry policy, token hash secret requirement, production store fail-closed.
2. Fix beta dashboard auth/token management: route `ProjectTokenManager` through Next proxy and add web tests.
3. Complete release packaging: missing distribution doc, release dry-run, checksums, install instructions.
4. Make CI source of truth: ensure Postgres integration lane, Prisma validation, CLI smoke, dashboard build, and release dry run are required checks.
5. Finish beta smoke: one command or documented script that seeds, logs in, uploads, views dashboard, creates/revokes token, and verifies audit log.
6. Update docs to match current browser auth, CLI versioning, install path, and production safety requirements.
7. Defer worker/webhook productionization unless beta explicitly includes GitHub/Slack/webhook workflows.

## Go/No-Go Beta Criteria

| Criterion                           | Go threshold                                                                                                        | Current assessment                                                 |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Local CLI runs without network/auth | `check --no-upload` and `ci validate` pass in CI smoke for Node and Python fixtures.                                | Mostly met via `.github/workflows/ci.yml`.                         |
| Upload privacy                      | API rejects `secret_value`, `blocked`, raw output by default, and clients cannot self-authorize raw output.         | Not met until telemetry policy is server-owned.                    |
| Token safety                        | No production default hash secret; project tokens shown once, hashed, scoped, revocable, expired tokens rejected.   | Partially met; default secret remains blocker.                     |
| Tenant isolation                    | Org/project routes enforce membership/project-token scope; cross-org tests run against memory and Postgres.         | Mostly met, but RLS still deferred.                                |
| Dashboard beta auth                 | Login, session cookie, server-side API reads, token management, logout all work behind tests.                       | Partially met; token manager bypasses proxy and web tests missing. |
| Release packaging                   | CLI artifacts for macOS/Linux/Windows build, checksums generated, install docs included, version metadata embedded. | Partially met; missing distribution doc blocks confidence.         |
| Database readiness                  | Migrations deploy cleanly in CI and readiness checks the active DB.                                                 | Mostly met if CI lane is required.                                 |
| Operational safety                  | Production refuses development auth, missing DB, and missing token hash secret.                                     | Partially met; auth safety exists, DB/hash fail-closed missing.    |
| Beta smoke                          | End-to-end local beta script validates API, web, seed, upload, token UI, audit log.                                 | Not met as a single verified smoke.                                |
| Documentation                       | Auth, upload, project tokens, release/install, deployment, rollback, support docs match behavior.                   | Partially met; release and browser auth docs lag code.             |

## Phase 6 Priority Recommendation

Phase 6 should prioritize beta trust boundaries over feature breadth:

1. Privacy policy cannot be client-controlled.
2. Hosted beta must fail closed on missing DB and hash secret.
3. Dashboard beta auth and token management must work through session-aware routes.
4. Release artifact dry run must be green and documented.
5. CI must prove the real Postgres path, not only memory store behavior.

Everything else is Phase 7 or later unless it blocks these gates.

## Phase 7A Remediation Status

Status date: 2026-05-19.

The Phase 6 no-go review above remains the historical baseline. Phase 7A
remediated the blocker set needed for a small controlled pilot:

- Closed top risks 1-4 by making check-run telemetry policy server-owned,
  failing production/hosted startup without persistence and a non-default
  `TOKEN_HASH_SECRET`, and routing dashboard project-token operations through
  same-origin Next proxy routes.
- Mitigated top risk 5 by adding `docs/cli-distribution.md` and keeping it in
  the GoReleaser archive. Local dry-run still requires Go; CI is the release
  lane for this workstation.
- Closed top risks 6-8 by constraining invite auth, adding meaningful web
  tests, and aligning Go/TypeScript consent values.
- Added hosted deployment, migration, rollback, beta smoke, auth, token,
  telemetry, and privacy documentation updates.
- Added webhook fail-closed behavior for hosted GitHub webhooks and a disabled
  Stripe placeholder.

Proof files/tests:

- API privacy/persistence/token/audit tests: `apps/api/test/api.test.ts`
- Dashboard session/proxy/UI tests: `apps/web/test/api.test.ts`,
  `apps/web/test/routes.test.ts`, `apps/web/test/dashboard.test.tsx`
- Webhook tests: `apps/webhook/test/github-signature.test.ts`
- Consent schema tests: `packages/config-schema/test/schema.test.ts`,
  `cli/internal/config/loader_test.go`,
  `cli/internal/core/execution/runner_test.go`
- Runbooks/docs: `docs/hosted-beta-deployment.md`,
  `docs/migration-runbook.md`, `docs/rollback-runbook.md`,
  `docs/cli-distribution.md`, `docs/beta-smoke-test.md`

Still open for later phases: concrete database RLS policies, Redis/edge-backed
rate limiting, multi-OS artifact execution smoke, retention cleanup, generated
OpenAPI, and UI polish. These remain acceptable for controlled beta only when
the hosted deployment follows the fail-closed Phase 7A runbooks.
