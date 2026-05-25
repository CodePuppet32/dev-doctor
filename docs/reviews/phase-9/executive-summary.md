# DevDoctor Phase 9 Executive Summary

Review date: 2026-05-24

Scope: post-Phase-9 stabilization gate. This pass inspected code, docs, scripts, CI workflows, migrations, and local validation surfaces. It did not modify source code, tests, workflows, migrations, schemas, Dockerfiles, package scripts, or implementation files.

## Overall Readiness Score

| Area                            |    Score | Gate                            |
| ------------------------------- | -------: | ------------------------------- |
| Technical MVP                   | 8.0 / 10 | Go                              |
| Controlled design partner pilot | 7.0 / 10 | Conditional go                  |
| Paid design partner             | 5.5 / 10 | No-go until blockers are closed |
| Broader hosted beta             | 5.0 / 10 | No-go                           |
| Public self-serve beta          | 3.5 / 10 | No-go                           |

## Recommendation

DevDoctor is ready for an internal demo and is close to a controlled, high-touch design partner pilot. It is not ready for paid pilots, broader hosted beta, or public self-serve beta until the Phase 9 runtime proof and operations gaps are closed.

Recommended next phase: **Phase 10: Paid Design Partner Launch**.

The product direction remains correct: local-first CLI checks, optional sanitized upload, API-owned telemetry policy, scoped hashed project tokens, no SaaS-supplied commands, no remote execution, aggregate dashboard views, runner-local GitHub Action, and aggregate-only Slack digest. The remaining risk is not the core architecture; it is whether the hosted path, retention jobs, release artifacts, and operational controls have been proven in real environments.

## Go / No-Go

| Gate                | Decision       | Rationale                                                                                                                                    |
| ------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Internal demo       | Go             | Local TypeScript, schema, Docker compose config, and selected unit/integration tests passed where local tooling allowed.                     |
| Controlled pilot    | Conditional go | Acceptable for 3-5 manually supported teams after each pilot environment passes hosted smoke, Docker stack smoke, and upload privacy checks. |
| Paid design partner | No-go          | Runtime hosted proof, retention/RLS safety, production error sanitization, alert wiring, and artifact trust must be closed first.            |
| Broader hosted beta | No-go          | Requires repeated real-env proof, operational alerting, incident process, multi-tenant confidence, and real pilot evidence.                  |
| Public beta         | No-go          | Requires public distribution hardening, self-serve onboarding, signing/provenance policy, scalable operations, and stronger support posture. |

## Top Blockers

| Severity | Blocker                                                                                                 | Evidence                                                                                                                                                                                                       | Blocks                                         |
| -------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| High     | Hosted beta and Docker stack smoke are implemented but not proven in a real runtime during this review. | `scripts/smoke-hosted-beta.sh`, `.github/workflows/hosted-beta-smoke.yml`, `scripts/docker-stack-smoke.sh`, `.github/workflows/docker-stack-smoke.yml`; local Docker daemon was unavailable.                   | Paid design partner, broader beta              |
| High     | Retention execution is not clearly safe under non-owner/RLS runtime.                                    | `scripts/retention-dry-run.mjs` uses direct Prisma queries without setting tenant or service context; docs use both `DEVDOCTOR_RETENTION_DAYS` and `DEVDOCTOR_CHECK_RUN_RETENTION_DAYS`.                       | Paid design partner, broader beta              |
| High     | Production API error handler can return raw internal error messages.                                    | `apps/api/src/app.ts` returns `error.message` for unhandled errors.                                                                                                                                            | Paid design partner, broader beta, public beta |
| High     | Operational metrics and alerts exist as beta scaffolding, not live production operations.               | `apps/api/src/lib/metrics.ts`, `docs/alerts-and-observability.md`; no verified hosted dashboards, paging, or alert routing.                                                                                    | Paid design partner, broader beta              |
| Medium   | Release trust is staged, not public-release complete.                                                   | `.goreleaser.yml`, `.github/workflows/release-candidate.yml`, `docs/release-security.md`; checksums and GitHub attestations exist, but OS/package-manager signing and user-facing verification are incomplete. | Public beta                                    |

## Top Non-Blocking Improvements

| Priority | Improvement                                                              | Why it matters                                                                                      |
| -------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| P1       | Update stale commercial/security docs after Phase 9.                     | `docs/commercial-beta-packaging.md` still frames some Phase 9 items as future blockers.             |
| P1       | Add attestation verification guidance to install and GitHub Action docs. | Beta users can verify checksums today, but provenance verification is not yet a normal path.        |
| P2       | Add pilot support SLA/contact expectations.                              | 3-5 design partner teams can onboard only with high-touch support.                                  |
| P2       | Add production privacy smoke tests for dashboard rendering.              | The product is aggregate-first today, but explicit regression tests reduce surveillance drift risk. |
| P2       | Add CLI golden tests and large-payload upload tests.                     | Real repo compatibility will depend on stable CLI payload shape and API rejection behavior.         |

## What Is Strong

- No second provider system was found. Providers still plug into the existing registry and detection graph.
- Upload remains optional and server-owned policy rejects raw output, sensitive key names, local machine metadata, developer identifiers, secrets, DSNs, and token-like evidence.
- Project tokens are hashed, scoped, revocable, expirable, audited, and cannot manage other tokens.
- Dashboard token operations use same-origin proxy routes and httpOnly cookies.
- GitHub Action examples run the CLI in the runner and default to no upload.
- Slack digest remains aggregate-only and admin-gated for send.
- Postgres RLS policies and non-owner-role tests exist.
- Release checksums and GitHub artifact attestations are present.

## What Is Not Yet Proven

- Real hosted beta environment smoke.
- Local Docker stack smoke, because Docker daemon was not running in this environment.
- Live Postgres RLS integration tests, because no local Postgres service was available.
- Go CLI tests and release dry-run, because `go`, `pnpm`, and `npx` were not on PATH.
- Public artifact trust model across install paths and package managers.
- Real pilot reports from actual external repositories.

## Phase 10A Remediation Status

| Blocker                          | Status                                                                                                                                             |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hosted beta smoke                | Mitigated, not closed by local proof. Script/workflow now support manual inputs, dry-run, redaction, auth path, Slack test-send gating, and summary. |
| Docker stack smoke               | Mitigated, not closed by local proof. Script now covers services, migrations, non-owner role classification, metrics policy, upload, dashboard APIs, audit, and shutdown. |
| Retention/RLS role context       | Mitigated with code and tests. Retention now uses org context per affected org and service context only for org discovery; Postgres test coverage was added. |
| Production API raw error leakage | Closed by local API tests. Global handler maps production errors to safe stable envelopes with request IDs.                                         |
| Alerting                         | Mitigated with a lightweight webhook notifier, test-alert script, redaction tests, and preflight/docs. Live webhook receipt still must be proven per environment. |
| Release trust                    | Mitigated for design partners with checksum/attestation guidance and a release-candidate checklist. Public signing/package-channel trust remains deferred. |

Local validation after remediation passed for TypeScript, selected ESLint, API/Web/API-client/worker/webhook tests, Prisma schema validation, docs check, Prettier check, Next build, Docker compose config, hosted smoke dry-run, and Docker smoke dry-run.

Still not proven locally: real hosted smoke, Docker runtime smoke, live Postgres/RLS lane, Go tests, Make, pnpm/npx aggregate commands, and release dry-run. Paid design partner acceptance should remain conditional until CI or a known runtime host supplies those evidence artifacts.
