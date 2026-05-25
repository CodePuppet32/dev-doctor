# Test Gap Analysis

Review date: 2026-05-18

Scope: static review of test files, package scripts, CI workflows, and obvious untested behavior. No test suite was run for this review.

## Current Test Strategy

The repo has a reasonable foundation:

- Go unit tests for config loading, CLI init/ci/version commands, JSON golden output, provider registry, provider behavior, fix planning, execution consent policy, telemetry filtering, and upload behavior.
- TypeScript unit tests for shared contracts, config schema, API client, API route behavior, worker no-op jobs, and webhook GitHub signatures.
- API memory-store tests cover auth, project tokens, check-run ingestion, filters, forbidden evidence, health, stack tags, and tenant boundary helpers.
- API Postgres integration tests now exist under `apps/api/test/integration/postgres.test.ts`.
- CI now includes TypeScript validation, Go CLI validation/smoke commands, and a Postgres integration job.
- GoReleaser release dry-run workflow exists as a manual workflow.

Overall assessment: good for Phase 5, not enough for beta release. The largest gaps are web/dashboard tests, production safety tests, release dry-run enforcement, and privacy tests around client-controlled telemetry policy.

## Current Coverage Map

| Area                      | Existing coverage                                                                         | Assessment                                                    |
| ------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| CLI config parsing        | `cli/internal/config/*_test.go`                                                           | Good baseline.                                                |
| CLI JSON output           | `cli/internal/output/json_test.go`                                                        | One golden test only; needs more command-level golden output. |
| CLI provider architecture | `cli/internal/providers/*_test.go`                                                        | Good baseline for built-ins.                                  |
| CLI consent policy        | `cli/internal/core/execution/runner_test.go`                                              | Good policy tests, but no future execution path tests.        |
| CLI upload filtering      | `cli/internal/core/telemetry/upload_filter_test.go`, `cli/internal/upload/upload_test.go` | Good baseline; needs payload-level canary coverage.           |
| API auth/token routes     | `apps/api/test/api.test.ts`                                                               | Good memory-store coverage.                                   |
| API Postgres path         | `apps/api/test/integration/postgres.test.ts`                                              | Good start; should be required in CI.                         |
| Dashboard                 | `apps/web/package.json` has `--passWithNoTests`                                           | Major gap.                                                    |
| Release                   | `.github/workflows/release-dry-run.yml` manual only                                       | Major gap for beta packaging.                                 |
| Webhook                   | GitHub signature tests only                                                               | Basic.                                                        |
| Worker                    | No-op job tests only                                                                      | Basic scaffold coverage.                                      |

## Missing Unit Tests

CLI:

- Command-level golden tests for `check --json`, `fix --json`, `version --json`, and failure exit codes.
- `ResolveSettings()` tests for precedence: `--no-upload`, env project token, CLI session, config upload, missing org/project, and explicit `--upload`.
- Upload payload tests proving branch/commit/os/arch behavior is stable and documented.
- Config schema parity tests for Go vs TypeScript consent values, especially `every_run` and `never`.
- Tests proving unknown consent modes fail closed if execution is ever wired.
- Provider error containment tests for providers that return detection errors.
- Windows path tests for config profiles and `.env.example` copy behavior.

API:

- Startup safety tests for missing `DATABASE_URL` and missing `TOKEN_HASH_SECRET` in production-like mode.
- `token-security.ts` tests that production refuses the default hash secret.
- Rate-limit tests covering reset behavior and per-token/per-project buckets.
- Audit-log unit tests for all security-relevant mutations and failed login attempts.
- Webhook secret startup tests; hosted/prod should not accept `devdoctor-local`.

Dashboard:

- `apiGet()` should be tested with and without `devdoctor_session` cookie.
- `AppShell` should be tested for logged-out and logged-in nav behavior.
- `ProjectTokenManager` should be tested to ensure it calls same-origin Next API routes, not the API base URL directly.
- Login form and `/api/beta-login` route should be tested for cookie flags and redirect behavior.
- Logout route should be tested for API revocation and cookie clearing.

## Missing Integration Tests

API/Postgres:

- Production store selection with real Prisma store only.
- Migration deployment from a clean database and from previous migration versions.
- Cross-org access denial for every route, including audit logs, org projects, token list/create/revoke, config validation, health, top failures, and stack.
- Project-token read scopes: `project:read` vs `project:health:read` vs upload-only.
- Idempotency under concurrent duplicate uploads.
- Large check-run payloads with many results.
- Retention/cleanup once implemented.

CLI/API:

- End-to-end upload from built CLI to local API with real Postgres and project token.
- Upload failure behavior: implicit upload should not break local checks; explicit `--upload` should fail with stable exit code.
- Logged-in CLI session upload path after `devdoctor login` and `devdoctor project link`.
- Sanitized payload rejection when a local provider emits a mislabeled DSN/token.

Dashboard/API:

- Browser beta login to dashboard page read path using httpOnly cookie.
- Project token create/list/revoke through Next proxy routes.
- Dashboard filters with URL-backed search params against real API data.
- Audit logs page with admin vs non-admin user sessions.

## Missing E2E/Smoke Tests

Required before beta:

- Local beta smoke:
  1. Start Postgres/Redis.
  2. Apply migrations.
  3. Seed demo org/project/token.
  4. Start API and web.
  5. Build CLI.
  6. Run `devdoctor check --upload` against a fixture.
  7. Verify dashboard project health, run detail, stack tags, top failures.
  8. Create and revoke a project token in dashboard.
  9. Verify audit logs show upload and token events.

- CLI artifact smoke:
  1. Build release artifact.
  2. Run `devdoctor --help`.
  3. Run `devdoctor --version`.
  4. Run `devdoctor version --json`.
  5. Run `devdoctor init --stack node`.
  6. Run `devdoctor ci validate --json`.
  7. Run `devdoctor check --json --no-upload`.

- Docker image smoke:
  1. Build API/web/worker/webhook images.
  2. Start API with missing required production env and assert it fails.
  3. Start API with Postgres and verify `/health` and `/ready`.
  4. Start web and verify login page plus authenticated dashboard route.

## Missing Security Tests

Highest priority:

- API rejects `raw_output` even when a client submits `orgPolicy.telemetry.allowRawOutput: true`.
- API rejects `sensitive_key_name` unless server-owned policy allows it.
- API rejects upload payloads with DSNs/tokens in all string fields that can carry evidence.
- API fails production startup when `TOKEN_HASH_SECRET` is absent or defaulted.
- API fails production startup when `DATABASE_URL` is absent.
- Project token cannot read or write another project in same org or another org.
- Project token cannot create/revoke project tokens.
- Viewer cannot create/revoke project tokens.
- Beta login failed attempts are rate-limited and audited without storing invite code.
- Webhook signatures reject missing secret in hosted/prod.
- CSRF tests for Next token proxy routes and logout.

Medium priority:

- CLI token store file permissions on POSIX.
- Device code replay after consume.
- Expired device code cannot be approved.
- Revoked CLI session cannot access dashboard/API.
- Audit log metadata never includes full tokens, env values, raw evidence, or DSNs.

## Missing Privacy Tests

- Golden upload payload should not include env values, raw output, home directory, usernames, machine names by default, DSNs, tokens, or dependency lists.
- Explicit `upload_machine_name` should be covered and documented.
- Explicit `upload_env_key_names` should cover only key names and never values.
- Dashboard run detail should not render evidence values if the product intends to show only keys/sensitivity.
- Top failures and recommendations should not group by individual developer identity.
- Time-to-green should stay hidden or explicitly labeled approximate until privacy-safe identity policy exists.

## Missing CLI Golden Tests

Current `cli/internal/output/json_test.go` covers a single `RunResult` encoder output. Add goldens for:

- `devdoctor version --json`.
- `devdoctor ci validate --json` success and invalid config failure.
- `devdoctor check --json --no-upload` for Node fixture.
- `devdoctor check --json --no-upload --profile api` for mixed monorepo fixture.
- `devdoctor fix --json` with repo-defined command, package install plan, Docker Compose start plan, and env file copy plan.
- Upload payload JSON contract from a representative check run.

These should be stable enough for CI users and GitHub PR checks.

## Missing Dashboard Tests

Current risk: `apps/web/package.json` runs `vitest run --passWithNoTests`, so dashboard behavior can regress silently.

Add at least:

- Login page renders and posts to `/api/beta-login`.
- `/api/beta-login` sets `devdoctor_session` with `httpOnly`, `sameSite=lax`, `secure` in production.
- `apiGet()` forwards cookie token as `Authorization: Bearer`.
- `ProjectTokenManager` uses same-origin `/api/orgs/.../tokens`.
- Token create displays the full token once.
- Token list never displays full token.
- Revoke disables revoked token action.
- Runs filters preserve query params and submit expected keys.
- Empty states are visible for no orgs, no projects, no runs, and filtered no runs.

## Missing CI Tests

Required CI gates for beta:

- `pnpm validate:ci`.
- `cd cli && go test ./...`.
- CLI build with version ldflags.
- CLI smoke on generated fixture configs.
- Postgres integration job with migration deploy.
- Release dry-run job, at least on manual workflow and preferably required before beta tags.
- Docker image build for API, web, worker, webhook.
- Prisma migrate deploy against clean Postgres.
- Prettier check after generated docs/reports are added.

CI gaps to close:

- Linux only for CLI smoke. Add macOS and Windows smoke before wider distribution.
- No dashboard component/route tests.
- Release dry-run currently references archive docs that are missing (`docs/cli-distribution.md`).
- No production-startup failure tests.

## Recommended Test Priority Order

1. Privacy blocker tests: server-owned telemetry policy and raw-output rejection.
2. Production safety tests: missing `DATABASE_URL`, missing/default `TOKEN_HASH_SECRET`, development auth in production.
3. Dashboard auth/token tests: beta login, cookie forwarding, token proxy, token create/revoke.
4. Release dry-run test and missing archive doc check.
5. Postgres integration as required CI.
6. CLI golden tests for JSON contracts and upload payloads.
7. Local beta E2E smoke script.
8. Docker image smoke tests.
9. Windows/macOS CLI smoke tests.
10. RLS/non-owner DB tests for Phase 7.

## Verification Status

Not run in this review:

- `pnpm test`
- `pnpm validate:ci`
- `cd cli && go test ./...`
- `pnpm test:postgres`
- `pnpm release:cli:dry-run`

Reason: the task is intentionally parallel and review-only, and Phase 6 implementation is actively modifying the working tree.

## Phase 7A Remediation Status

Status date: 2026-05-19.

The missing-test inventory above is preserved as the original review. Phase 7A
added focused tests for the beta blockers:

| Gap                        | Status    | Coverage                                                                                                                                                                                       |
| -------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Upload privacy policy      | closed    | API tests prove client `orgPolicy` cannot enable raw output or sensitive key names, strict safe evidence is accepted, and rejected sensitivity classes fail closed.                            |
| Production persistence     | closed    | API tests cover production missing `DATABASE_URL`, explicit local memory mode, production memory rejection, and readiness failure when persistence is unavailable.                             |
| Token hash secret          | closed    | API tests cover production missing/default secret rejection and deterministic test hashing.                                                                                                    |
| Dashboard auth/token proxy | closed    | Web route tests cover beta-login cookie attributes, logout clearing, server-side `apiGet()` cookie forwarding, token proxy create/list/revoke, missing session, and Origin rejection.          |
| Dashboard UI               | closed    | RTL tests cover login render, same-origin token manager calls, full-token display once, list without full token, revoke action, filters, empty states, privacy notice, and stack filter links. |
| Consent enum parity        | closed    | TypeScript schema tests and Go config/execution tests cover supported values, unknown rejection, `every_run`, `never`, and invalid repo command approval.                                      |
| Webhook fail-closed        | closed    | Webhook tests cover production missing secret rejection, local/test behavior, missing/invalid GitHub signatures, and Stripe disabled response.                                                 |
| Audit completion           | mitigated | API tests cover failed beta login audit without invite code, project/org creation, forbidden access, token revocation/failure metadata without full token, and upload audit.                   |
| Release docs gap           | mitigated | GoReleaser archive references existing docs; local dry-run is blocked by missing Go on this workstation and remains CI-gated.                                                                  |
| Beta smoke                 | mitigated | `scripts/smoke-beta.sh` now exercises seed, upload, API/dashboard queries, revoke/failure, audit logs, and secret-canary checks. Local execution still requires running Docker/Postgres/Redis. |

Local validation results for this pass are captured in the implementation
summary/final response. Remaining CI-only lanes on this workstation are Go CLI,
Make, release dry-run, shellcheck, and Postgres integration because the local
toolchain lacks Go/Make/shellcheck and Docker Desktop is not running.

## Phase 8 Test Status

Status date: 2026-05-24.

New or expanded coverage:

- API unit tests for Redis limiter behavior, hashed keys, production limiter
  safety, OpenAPI path coverage, Slack digest preview/send, and retention
  confirmation.
- Postgres integration test for RLS with a non-owner role.
- Go profile path handling test for relative and absolute profile roots.
- CI matrix smoke for CLI commands on Ubuntu, macOS, and Windows.
- Release workflows verify checksums and execute the Linux archive.

Remaining gaps:

- Hosted app running as a non-owner DB role.
- Signed/provenance-backed artifact verification.
- Real pilot repo compatibility results.
- Runtime Docker Compose smoke for API/web/worker together.
- Production metrics/alerts around rate limiting, retention, and Slack send
  failures.

## Phase 9 Test Status

Status date: 2026-05-24.

New or expanded coverage:

- API unit tests for hosted runtime DB URL rejection.
- API unit tests for safe metrics, metrics access policy, evidence rejection
  counters, rate-limit counters, and Slack send failure counters.
- Postgres integration test for hosted-like app traffic through a non-owner DB
  role with tenant context.
- API client/OpenAPI alignment tests.
- Manual hosted-beta smoke workflow.
- Docker stack smoke script and compose file for runtime image proof.

Still needs live execution:

- Hosted beta smoke against the actual hosted environment.
- Docker stack smoke on a machine with Docker available.
- Postgres integration lane in CI or local Docker.
- GitHub artifact attestation verification on a real workflow artifact.
- Real pilot report from at least one partner repository.
