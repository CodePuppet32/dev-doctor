# Release Readiness Checklist

Review date: 2026-05-18

Scope: beta release readiness for CLI, API, dashboard, worker, webhook, database, auth, observability, deployment, rollback, docs, and support. Status reflects static inspection of the current working tree.

Status legend:

- `go`: ready enough for beta.
- `partial`: present but needs verification or hardening.
- `blocker`: must be fixed before beta.
- `later`: acceptable to defer beyond beta.

## CLI Release Checklist

| Item                         | Status  | Notes                                                                                                         |
| ---------------------------- | ------- | ------------------------------------------------------------------------------------------------------------- |
| CLI builds from source       | partial | `scripts/build-cli.mjs` and CI Go build exist. Needs local/CI confirmation.                                   |
| Version command exists       | partial | `devdoctor version --json` exists via `cli/internal/app/commands/version.go`.                                 |
| Version metadata embedded    | partial | CI and GoReleaser ldflags set version/commit/date/channel.                                                    |
| `--version` works            | partial | CI smoke calls `./dist/devdoctor --version`.                                                                  |
| Stable JSON output           | partial | One golden output test exists; add command-level goldens.                                                     |
| Runs without network/auth    | go      | `check --no-upload` remains supported.                                                                        |
| Upload optional              | go      | Upload disabled by default and `--no-upload` wins.                                                            |
| Upload failures scoped       | partial | Explicit `--upload` returns upload failure; implicit token/config upload appears non-blocking. Document this. |
| Dry-run-first fixes          | go      | Only safe env copy applies with `--yes`; install/service plans are manual.                                    |
| Risk classification in plans | partial | Present, but command consent enum drift needs fix.                                                            |
| Cross-platform artifacts     | partial | GoReleaser targets darwin/linux/windows amd64/arm64 except windows arm64. Need dry-run proof.                 |
| Checksums                    | partial | GoReleaser checksum config exists.                                                                            |
| Signing/provenance           | later   | Required before public release, not beta blocker if checksums are documented.                                 |
| Install docs                 | blocker | `.goreleaser.yml` includes missing `docs/cli-distribution.md`.                                                |
| Local install scripts        | partial | `scripts/build-cli.mjs` exists; no user-facing install script verified.                                       |

## API Release Checklist

| Item                              | Status  | Notes                                                                                               |
| --------------------------------- | ------- | --------------------------------------------------------------------------------------------------- |
| Health endpoint                   | go      | `/health` exists.                                                                                   |
| Readiness endpoint                | partial | `/ready` checks store readiness when implemented.                                                   |
| Request IDs                       | go      | Fastify request IDs and `x-request-id` header exist.                                                |
| Auth required by default          | go      | Anonymous org routes reject by default.                                                             |
| Development auth production guard | go      | `assertProductionAuthSafety()` refuses development auth in production unless explicitly overridden. |
| Missing DB fails closed           | blocker | `createDefaultStore()` falls back to memory without `DATABASE_URL`.                                 |
| Token hash secret required        | blocker | Default hash secret exists.                                                                         |
| Rate limiting                     | partial | In-process limiter exists; not multi-instance safe.                                                 |
| Error shape stable                | partial | `toErrorResponse()` centralizes shape; zod errors surface raw messages.                             |
| OpenAPI                           | later   | `/openapi.json` is a stub.                                                                          |
| API Docker image                  | partial | Dockerfile and `start` script exist; needs image smoke.                                             |
| Production env validation         | blocker | Needs DB/hash secret/webhook secret fail-closed checks.                                             |

## Dashboard Release Checklist

| Item                    | Status  | Notes                                                                      |
| ----------------------- | ------- | -------------------------------------------------------------------------- |
| Dashboard build script  | go      | `apps/web/package.json` has `build` and `start`.                           |
| Web Dockerfile          | partial | Dockerfile exists; needs image smoke.                                      |
| Browser beta login      | partial | Login page and `/api/beta-login` exist.                                    |
| Secure session cookie   | partial | httpOnly, sameSite=lax, secure in production. Needs tests.                 |
| Authenticated API reads | partial | `apiGet()` forwards cookie as bearer token on server reads.                |
| Token management UI     | blocker | `ProjectTokenManager` still fetches direct API URL, not same-origin proxy. |
| Token proxy routes      | partial | Next proxy routes exist for token operations.                              |
| CSRF protection         | partial | Token proxy checks `Origin`; add tests and consider logout CSRF.           |
| URL-backed filters      | partial | Runs page uses query params; needs tests.                                  |
| Privacy framing         | go      | Copy emphasizes aggregate setup health.                                    |
| Empty states            | partial | Present but needs visual/test coverage.                                    |
| Dashboard tests         | blocker | `--passWithNoTests` means no effective coverage.                           |
| Visual/demo polish      | partial | Some pages appear to contain mojibaked middle-dot text.                    |

## Worker And Webhook Checklist

| Item                          | Status                      | Notes                                                                                          |
| ----------------------------- | --------------------------- | ---------------------------------------------------------------------------------------------- |
| Worker starts                 | partial                     | `start` script and Dockerfile exist.                                                           |
| Worker Redis config           | partial                     | Uses `REDIS_URL` fallback. Needs readiness/failure behavior.                                   |
| Worker jobs                   | later                       | Jobs are no-op scaffolds. Do not position as production integrations.                          |
| Webhook starts                | partial                     | `start` script and Dockerfile exist.                                                           |
| GitHub signature verification | partial                     | Unit tests exist.                                                                              |
| Webhook secret fail-closed    | blocker for hosted webhooks | Defaults to `devdoctor-local`.                                                                 |
| Stripe webhook                | later                       | Receiver is deferred and accepts requests. Keep disabled/not advertised.                       |
| Queue enqueue path            | later                       | Webhook currently returns job-shaped response; review actual enqueue before integrations beta. |

## Database And Migration Checklist

| Item                   | Status  | Notes                                                                  |
| ---------------------- | ------- | ---------------------------------------------------------------------- |
| Prisma schema present  | go      | `prisma/schema.prisma`.                                                |
| Migrations present     | partial | `0001` through `0005` exist in working tree.                           |
| Migrate deploy in CI   | partial | CI Postgres job runs `prisma migrate deploy`.                          |
| Org-scoped tables      | go      | Tenant-owned core tables include `org_id`.                             |
| Useful indexes         | partial | Core org/project indexes exist; review volume indexes after beta data. |
| RLS strategy           | partial | RLS enabled, but no concrete policies.                                 |
| Retention              | partial | Retention env documented, deletion job deferred.                       |
| JSON validation        | partial | API validates payload before persistence; DB JSON remains flexible.    |
| Data cleanup           | partial | Test cleanup exists; product cleanup/retention not implemented.        |
| Production DB required | blocker | API can use memory store without DB.                                   |

## Auth And Token Checklist

| Item                     | Status  | Notes                                                                        |
| ------------------------ | ------- | ---------------------------------------------------------------------------- |
| Project token generation | go      | `ddp_` random tokens.                                                        |
| Project token hashing    | partial | Hashing exists, but default secret is blocker.                               |
| Project token scope      | go      | Org/project/scopes enforced for checked routes.                              |
| Token revocation         | go      | Revoke route and auth rejection exist.                                       |
| Token expiry             | go      | Expiry checked.                                                              |
| CLI session generation   | partial | `ddc_` sessions exist.                                                       |
| Browser session          | partial | Cookie stores bearer session token; no refresh rotation.                     |
| Beta login               | partial | Invite-code based; acceptable only for controlled beta after role hardening. |
| Device login             | partial | Good local beta shape; production approval still deferred.                   |
| Logout                   | partial | Revokes CLI session and clears cookie; add tests.                            |
| CSRF                     | partial | Needs route-level tests and explicit policy.                                 |
| Audit logs               | partial | Key events covered; failed beta login and org/project creation gaps remain.  |

## Observability Checklist

| Item                    | Status  | Notes                                                                             |
| ----------------------- | ------- | --------------------------------------------------------------------------------- |
| Structured startup logs | partial | API/worker/webhook print JSON startup logs.                                       |
| Request IDs             | go      | API request IDs present.                                                          |
| Health/readiness        | partial | API and webhook health; API readiness checks store. Worker lacks health endpoint. |
| Audit logs              | partial | Available for security/product events.                                            |
| Metrics                 | later   | No metrics exporter.                                                              |
| Error tracking          | later   | Not present.                                                                      |
| Log secret safety       | partial | Startup logs avoid secrets; audit logs require more tests.                        |
| Rate-limit visibility   | later   | No counters/metrics.                                                              |

## Deployment Checklist

| Item                             | Status             | Notes                                                                                        |
| -------------------------------- | ------------------ | -------------------------------------------------------------------------------------------- |
| Local compose                    | partial            | Infra compose covers Postgres/Redis only.                                                    |
| Service Dockerfiles              | partial            | API/web/worker/webhook Dockerfiles exist.                                                    |
| Production env docs              | partial            | `docs/operations.md` exists but needs fail-closed requirements.                              |
| Hosted deployment guide          | blocker            | No full hosted beta deployment runbook found.                                                |
| Migrations before app start      | partial            | CI does migrate deploy; deployment runbook needed.                                           |
| Secrets required                 | blocker            | `TOKEN_HASH_SECRET`, DB URL, webhook secret checks need hardening/docs.                      |
| Development auth blocked in prod | go                 | Guard exists.                                                                                |
| Reverse proxy/TLS                | blocker for hosted | No hosted TLS/cookie domain guidance.                                                        |
| CORS policy                      | partial            | Dashboard uses server-side proxy for most reads; direct browser API calls should be removed. |
| Release artifact publishing      | partial            | Dry-run exists; publishing/signing deferred.                                                 |

## Rollback Checklist

| Item                  | Status             | Notes                                                                    |
| --------------------- | ------------------ | ------------------------------------------------------------------------ |
| CLI rollback          | partial            | Versioned artifacts planned; no documented rollback/install channel.     |
| API rollback          | partial            | Docker image rollback possible in principle; no runbook.                 |
| Dashboard rollback    | partial            | Docker image rollback possible in principle; no runbook.                 |
| Migration rollback    | blocker            | No rollback or forward-fix policy documented.                            |
| Token secret rotation | partial            | Docs mention changing secret invalidates tokens; no emergency procedure. |
| Bad release detection | later              | No smoke/monitor gate documented.                                        |
| Data restore          | blocker for hosted | No backup/restore runbook.                                               |

## Docs Checklist

| Item                        | Status  | Notes                                                                                |
| --------------------------- | ------- | ------------------------------------------------------------------------------------ |
| Architecture docs           | go      | Existing ADRs and architecture docs are strong.                                      |
| Security/privacy docs       | partial | Good baseline, needs update for browser beta auth and server-owned telemetry policy. |
| Auth docs                   | partial | Mentions browser cookies as TODO, but code now has beta login/session cookie.        |
| Project token docs          | partial | Good baseline; add dashboard flow and proxy/session caveats after fix.               |
| Postgres integration docs   | go      | Present.                                                                             |
| Operations docs             | partial | Needs production fail-closed env requirements.                                       |
| CLI distribution docs       | blocker | Missing `docs/cli-distribution.md` referenced by GoReleaser.                         |
| Hosted beta deployment docs | blocker | Not found.                                                                           |
| Rollback docs               | blocker | Not found.                                                                           |
| Support/onboarding docs     | partial | Demo docs exist; pilot support path missing.                                         |

## Beta Support Checklist

| Item                            | Status  | Notes                                                              |
| ------------------------------- | ------- | ------------------------------------------------------------------ |
| Known limitations list          | partial | Scattered in docs; consolidate for beta users.                     |
| Pilot onboarding guide          | blocker | Needs install, token, upload, dashboard, privacy, support contact. |
| Issue template or feedback path | partial | Not reviewed/found.                                                |
| Demo script                     | partial | `scripts/run-demo.sh` prints steps; not a verified smoke.          |
| Troubleshooting                 | partial | Some docs exist; add auth/upload/dashboard troubleshooting.        |
| Privacy FAQ                     | partial | Principles exist; add concrete payload examples.                   |
| Incident response               | later   | Needed before broader hosted beta.                                 |

## Go/No-Go Table

| Gate                   | Status  | Required before go                                                        |
| ---------------------- | ------- | ------------------------------------------------------------------------- |
| Local-first CLI        | go      | Keep current behavior.                                                    |
| Privacy-safe upload    | blocker | Remove client-controlled telemetry policy and test raw-output rejection.  |
| Token security         | blocker | Require non-default `TOKEN_HASH_SECRET` for hosted/prod.                  |
| Persistence safety     | blocker | Production must not fall back to memory store.                            |
| Dashboard beta auth    | blocker | Fix token manager proxy path and add web tests.                           |
| Release artifacts      | blocker | Add missing distribution doc and run release dry-run.                     |
| CI source of truth     | partial | Ensure Postgres integration and CLI smoke are required.                   |
| Deployment readiness   | blocker | Add hosted beta deployment and rollback runbooks.                         |
| Product/demo readiness | partial | Add verified beta smoke and polish UI encoding issues.                    |
| Phase 7 runway         | partial | Defer GitHub/Slack/webhook production features until beta core is stable. |

## Release Recommendation

Current recommendation: no-go for external beta until the blockers above are closed. A local internal demo is reasonable after CI is green, but it should be clearly labeled as local/dev-mode if it uses development auth, deterministic demo tokens, or memory storage.

## Phase 7A Remediation Status

Status date: 2026-05-19.

The checklist above remains the original Phase 6B release gate. Phase 7A moves
the small controlled-pilot recommendation from no-go to release-candidate with
the following constraints:

| Gate                   | Phase 7A Status        | Evidence                                                                                                                                                                             |
| ---------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Privacy-safe upload    | go                     | API rejects client attempts to loosen telemetry policy and blocks raw output, sensitive key names, blocked/secret evidence, DSNs, token-like values, and env-value patterns.         |
| Token security         | go                     | Production/hosted startup requires a non-default `TOKEN_HASH_SECRET`; rotation impact and procedure are documented.                                                                  |
| Persistence safety     | go                     | Production/hosted/API persistence-required modes require `DATABASE_URL`; memory store is explicit local/test only.                                                                   |
| Dashboard beta auth    | go                     | Session cookie is httpOnly sameSite=lax, secure in production, and token UI uses same-origin proxy routes with Origin checks.                                                        |
| Release artifacts      | mitigated              | `docs/cli-distribution.md` exists and GoReleaser references only existing files. Local release dry-run is blocked by missing Go on this workstation; CI must remain source of truth. |
| Deployment readiness   | go for controlled beta | Hosted deployment, migration, and rollback runbooks now exist and document fail-closed startup checks.                                                                               |
| Product/demo readiness | mitigated              | `scripts/smoke-beta.sh` now covers seed, upload, dashboard/API queries, token revoke/failure, audit logs, and secret-canary checks. PowerShell smoke remains a smaller setup helper. |
| CI source of truth     | partial                | Existing CI covers TypeScript, Go, Postgres, and release lanes. Local workstation cannot run Go/Make/Postgres Docker lanes today, so those remain CI-gated.                          |

Required before tagging any beta release candidate:

- CI must run and pass Go CLI tests, release dry-run, Prisma validation,
  TypeScript lint/typecheck/test/build, and Postgres integration.
- Hosted deployments must set `NODE_ENV=production`,
  `DEVDOCTOR_REQUIRE_PERSISTENCE=true`, `DATABASE_URL`,
  `TOKEN_HASH_SECRET`, `DEVDOCTOR_BETA_INVITE_ORG_ID`, and
  `DEVDOCTOR_BETA_INVITE_ROLE`.
- If GitHub webhook routing is enabled in hosted mode,
  `WEBHOOK_GITHUB_SECRET` must be set to a non-local value. Stripe webhook must
  remain disabled until verified signature handling exists.

## Phase 7B Release Candidate Addendum

Status date: 2026-05-24.

| Gate               | Phase 7B Status | Evidence                                                                                                                 |
| ------------------ | --------------- | ------------------------------------------------------------------------------------------------------------------------ |
| CI source of truth | go              | `docs/ci-source-of-truth.md` maps required CI jobs and local fallbacks.                                                  |
| Release dry-run    | go              | `release-dry-run.yml` runs on beta branches/tags; `release-candidate.yml` runs GoReleaser dry-run.                       |
| Multi-OS CLI smoke | partial         | Release-candidate CI executes OS-native CLI smoke on Linux, macOS, and Windows. Published archive smoke remains Phase 8. |
| Docker image smoke | partial         | Release-candidate CI builds API, web, and worker images. Runtime compose smoke remains manual.                           |
| GitHub PR check    | go for MVP      | `actions/devdoctor-check/action.yml` runs `ci validate` and `check --no-upload` by default with optional token upload.   |
| Slack digest       | preview         | Aggregate-only digest generator and tests exist; real Slack send path is deferred.                                       |
| Pilot onboarding   | go              | Pilot readiness, onboarding, support, feedback, and visual QA docs exist.                                                |
| Retention          | partial         | Dry-run reporting exists; destructive cleanup remains deferred.                                                          |
| OpenAPI            | partial         | Minimal endpoint contract exists; generated schemas remain deferred.                                                     |

## Phase 8 Broader-Beta Addendum

Status date: 2026-05-24.

| Gate                     | Phase 8 Status      | Evidence                                                                                                                                        |
| ------------------------ | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Redis-backed rate limits | go for broader beta | Redis limiter is implemented for hosted/production, memory is local/test or explicit override only, and stable `RATE_LIMITED` responses remain. |
| RLS / DB isolation       | partial             | Concrete policies and non-owner tests exist. Hosted app still needs a non-owner DB role before claiming full DB-enforced isolation.             |
| Release artifacts        | partial             | Checksums and Linux archive execution smoke run in CI. Signing/provenance remains a pre-public-launch requirement.                              |
| OpenAPI                  | go for beta         | Maintained contract covers supported beta endpoints and excludes deferred surfaces.                                                             |
| Retention                | go for beta         | Dry-run remains default; execute requires typed confirmation and writes audit events.                                                           |
| Slack digest             | go for opt-in pilot | Preview/send routes exist; send requires admin/owner, explicit opt-in config, rate limit, audit log, and aggregate-only content.                |
| Real repo validation     | go                  | `pnpm pilot:validate` and compatibility report template support non-invasive pilot runs.                                                        |
| Multi-OS confidence      | improved            | CI matrix runs CLI smoke on Linux, macOS, and Windows without Docker/Postgres dependencies.                                                     |

Recommendation: broader-beta ready for design partners with written limits. Not
ready for public/paid launch until signing/provenance, non-owner hosted DB role,
operational monitoring, and real pilot feedback are complete.

## Phase 9 Pilot-Proof Addendum

Status date: 2026-05-24.

| Gate                     | Phase 9 Status      | Evidence                                                                                                                                                 |
| ------------------------ | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hosted non-owner DB role | ready to verify     | Runtime guard rejects detectable owner/admin or migration URLs; Prisma store sets tenant context; docs cover `DATABASE_URL_MIGRATE` and app role grants. |
| RLS runtime proof        | partial             | Postgres integration now covers hosted-like app traffic through a non-owner role. Actual hosted DB role still needs environment proof.                   |
| Hosted beta smoke        | ready to run        | `scripts/smoke-hosted-beta.sh` and `hosted-beta-smoke.yml` exist and avoid printing tokens.                                                              |
| Release provenance       | partial-go          | GitHub artifact attestations are generated for release-candidate workflow artifacts; local dry-run artifacts remain checksummed only.                    |
| Operational metrics      | go for beta         | `/metrics` exposes safe aggregate counters; hosted mode requires a metrics token.                                                                        |
| Pilot reports            | go                  | Templates, examples, and generator exist under `docs/pilot-reports/`.                                                                                    |
| Pilot triage             | go                  | Issue templates and `docs/pilot-triage.md` exist.                                                                                                        |
| Design partner ops       | go for manual pilot | Design-partner, invoicing, and security FAQ docs exist; no billing code was added.                                                                       |
| Docker runtime smoke     | ready to run        | `docker-compose.beta-smoke.yml` and `scripts/docker-stack-smoke.sh` exist.                                                                               |
| OpenAPI/API client       | go for beta         | API client methods align with documented beta endpoints and tests exclude deferred surfaces.                                                             |

Step-back recommendation: ready to invite real design partners only after the
hosted smoke and Docker stack smoke have been run successfully in the target
environment. Not ready for public self-serve launch.
