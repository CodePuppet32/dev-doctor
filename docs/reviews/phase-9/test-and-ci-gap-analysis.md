# Phase 9 Test and CI Gap Analysis

## Summary

The local validation that could run was generally healthy. TypeScript checks, Prisma schema validation, Docker compose config validation, and selected Vitest suites passed. The main gap is that several release-critical lanes require missing local tooling or services: Go, pnpm/npx, live Postgres, Docker daemon, release dry-run, hosted smoke, and full CI status.

CI should be treated as the source of truth for Phase 10, but paid design partner launch should require current green evidence for the exact release candidate.

## Local Validation Results

| Command                                                                                                                                                                           | Result | Notes                                          |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------------------------------------------- |
| `.\node_modules\.bin\tsc.CMD --noEmit -p apps\api\tsconfig.json`                                                                                                                  | Passed | API TypeScript.                                |
| `.\node_modules\.bin\tsc.CMD --noEmit -p apps\web\tsconfig.json`                                                                                                                  | Passed | Web TypeScript.                                |
| `.\node_modules\.bin\tsc.CMD --noEmit -p apps\worker\tsconfig.json`                                                                                                               | Passed | Worker TypeScript.                             |
| `.\node_modules\.bin\tsc.CMD --noEmit -p apps\webhook\tsconfig.json`                                                                                                              | Passed | Webhook TypeScript.                            |
| `.\node_modules\.bin\tsc.CMD --noEmit -p packages\api-client\tsconfig.json`                                                                                                       | Passed | API client TypeScript.                         |
| `DATABASE_URL=... .\node_modules\.bin\prisma.CMD validate --schema prisma\schema.prisma`                                                                                          | Passed | Schema validity only; not a live DB/RLS proof. |
| `docker compose -f docker-compose.beta-smoke.yml config --quiet`                                                                                                                  | Passed | Compose syntax/config only.                    |
| `.\node_modules\.bin\vitest.CMD run apps\api\test\api.test.ts packages\api-client\test\client.test.ts apps\worker\test\worker.test.ts apps\webhook\test\github-signature.test.ts` | Passed | 4 files, 51 tests.                             |
| `..\..\node_modules\.bin\vitest.CMD run --config vitest.config.mjs test\routes.test.ts test\dashboard.test.tsx test\api.test.ts test\marketing.test.tsx` from `apps\web`          | Passed | 4 files, 16 tests.                             |

## Not Run Locally

| Area                                                | Reason                                                                            |
| --------------------------------------------------- | --------------------------------------------------------------------------------- |
| `npx pnpm@9.15.4 install/lint/typecheck/test/build` | `pnpm` and `npx` were not available on PATH.                                      |
| `cd cli && go test ./...`                           | `go` was not available on PATH.                                                   |
| `make test`                                         | Not attempted; Windows environment and prior repo guidance favor direct binaries. |
| Postgres integration/RLS tests                      | No local Postgres service was available; Docker daemon was not running.           |
| Docker stack smoke                                  | Docker CLI exists, but daemon was not running.                                    |
| Hosted beta smoke                                   | Requires real hosted environment variables and CLI binary.                        |
| Release dry-run                                     | Requires Go/Goreleaser release tooling not available locally.                     |
| Real Slack send                                     | Intentionally not run in review.                                                  |

## Coverage Review

| Area                         | Evidence Found                                                                            | Gap                                                                       |
| ---------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| TypeScript tests             | API, web, worker, webhook, and API client test surfaces exist and selected suites passed. | Full monorepo test script was not run locally.                            |
| Go tests                     | CLI source and release workflow exist.                                                    | Go unavailable locally; rely on CI.                                       |
| Postgres integration tests   | `apps/api/test/integration/postgres.test.ts`.                                             | Live DB lane not run locally.                                             |
| RLS/non-owner DB tests       | Non-owner role and hosted-like traffic tests exist.                                       | Must be required in CI and proven green for each release candidate.       |
| Redis limiter tests          | Rate limiter implementation and API tests exist.                                          | Add Redis-backed integration coverage under hosted-like failure modes.    |
| Slack send tests             | Mock sender path included in selected API test run.                                       | Real send intentionally not run; add failure/rate-limit cases if missing. |
| OpenAPI/API client alignment | API client TypeScript passed; beta contract docs exist.                                   | Run contract generation/alignment in CI for every release candidate.      |
| Dashboard tests              | Selected dashboard route/component tests passed.                                          | Add surveillance-regression tests for aggregate-only display.             |
| CLI golden tests             | CLI docs and action examples exist.                                                       | Need golden payload tests and real repo fixture runs.                     |
| GitHub Action tests          | Composite action and examples exist.                                                      | Need checksum/provenance verification smoke and secret redaction tests.   |
| Release dry-run              | Workflow exists.                                                                          | Not run locally.                                                          |
| Multi-OS smoke               | Workflow exists.                                                                          | Current run status not verified in this review.                           |
| Docker stack smoke           | Script and workflow exist; compose config valid.                                          | Runtime smoke not run due Docker daemon.                                  |
| Hosted beta smoke            | Script and workflow exist.                                                                | Needs real environment run.                                               |

## Missing Tests

| Priority | Missing or Weak Test                                                        | Why It Matters                                               |
| -------- | --------------------------------------------------------------------------- | ------------------------------------------------------------ |
| P0       | Retention dry-run and execute under hosted-like non-owner/admin role model. | Prevents cross-tenant deletion and proves audit behavior.    |
| P0       | Production error sanitization test.                                         | Prevents internal details leaking to hosted users.           |
| P0       | Hosted beta smoke as required CI/manual gate.                               | Proves API/web/auth/upload/privacy path in real environment. |
| P0       | Docker stack smoke runtime execution.                                       | Proves local deployment artifacts work together.             |
| P1       | Redis-backed limiter integration with Redis outage behavior.                | Rate limiting is a hosted abuse boundary.                    |
| P1       | CLI upload golden payload tests.                                            | Protects upload schema/privacy compatibility.                |
| P1       | Dashboard aggregate-only regression tests.                                  | Prevents surveillance-oriented drift.                        |
| P1       | GitHub Action redaction and upload/no-upload behavior tests.                | Protects CI privacy claims.                                  |
| P2       | Release artifact provenance verification test.                              | Improves public trust path.                                  |
| P2       | Worker queue readiness/stalled-job test.                                    | Improves operations confidence.                              |

## Flaky Risk

- Hosted smoke can be flaky unless it uses stable seeded projects and bounded retries.
- Docker stack smoke depends on local daemon availability and image build cache.
- Postgres/RLS tests require strict setup/teardown of temporary roles.
- Browser/dashboard tests can be sensitive to Next.js app-router changes.

## Local vs CI Gaps

Local environment gaps:

- `go`, `pnpm`, and `npx` unavailable.
- Docker daemon unavailable.
- Live Postgres unavailable.

CI should own:

- Full monorepo install/build/test.
- Go CLI tests.
- Postgres/RLS integration.
- Release dry-run and artifact checks.
- Multi-OS smoke.
- Docker stack smoke.
- Hosted beta smoke after deploy.

## Recommended Priority Order

1. Retention/RLS role-context tests.
2. Production error sanitization tests.
3. Hosted beta smoke required evidence.
4. Docker stack smoke runtime evidence.
5. Redis limiter hosted-mode tests.
6. GitHub Action privacy and artifact verification tests.
7. CLI golden payload tests.
8. Dashboard aggregate-only tests.
9. Real-repo validation reports.
