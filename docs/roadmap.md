# Roadmap

## Phase 7B: Trusted Team Adoption

Status: in progress.

Completed in this pass:

- CI source-of-truth documentation.
- Beta-tag release dry-run trigger.
- Release-candidate workflow with multi-OS CLI smoke and Docker image build smoke.
- Deployment preflight script.
- Retention dry-run script.
- GitHub Action PR check MVP and examples.
- Aggregate-only Slack digest preview generator and tests.
- Marketing landing page for controlled beta pilots.
- Pilot readiness, onboarding, support, feedback, and visual QA docs.

Deferred with rationale:

- Redis-backed rate limiting: keep in-process limiter for controlled beta and use platform/edge limits in hosted deployments until the API package takes an intentional Redis dependency.
- RLS policy implementation: application-layer scoping remains the beta control; concrete RLS policies need non-owner DB tests before they protect production data.
- OpenAPI generation: `/openapi.json` remains a stub until external API consumers exist; docs cover the supported beta workflows.
- Multi-OS published artifact execution: release-candidate CI runs OS-native CLI smoke; executing downloaded archives after publish remains a Phase 8 release gate.

## Phase 8 Candidate

- Redis or edge-backed distributed rate limits.
- Concrete Postgres RLS policies with tenant-isolation DB tests.
- Generated or maintained OpenAPI contract for public beta endpoints.
- Retention delete mode after dry-run review.
- Signed/provenance-backed release artifacts.
- Slack opt-in install and send path.
- Broader public beta support model.

## Phase 8: Broader Beta Hardening

Status: implemented for broader beta validation; not yet public/paid launch.

Completed in this pass:

- Redis-backed API rate limiter with memory fallback only for local/test or
  explicit isolated override.
- Concrete Postgres RLS policies plus non-owner DB role isolation tests.
- Release workflow checksum verification and Linux archive execution smoke.
- Maintained `/openapi.json` beta API contract.
- Retention execute mode with explicit confirmation and audit events.
- Opt-in aggregate-only Slack digest send route with mock/test mode.
- Real-repo validation script, checklist, and compatibility report template.
- CI CLI smoke matrix for Ubuntu, macOS, and Windows.
- Commercial beta packaging, demo script, pilot demo checklist, and ROI one-pager.

Remaining for Phase 9:

- Run hosted app through a non-owner DB role and remove owner-bypass reliance.
- Add signing/provenance attestations before public distribution.
- Incorporate real pilot repo findings into provider/rule-pack behavior.
- Add production metrics/alerts for rate limits, retention jobs, and Slack send
  failures.
- Keep enterprise SSO, billing, remote execution, auto-fix PRs, marketplace, and
  developer surveillance out of scope unless separately approved.

## Phase 9: Real Pilot Proof

Status: implemented for pilot proving; hosted execution still needs an actual
environment run.

Completed in this pass:

- Hosted/prod runtime DB URL guard for detectable owner/admin roles and matching
  migration URLs.
- Prisma tenant context transactions for org-scoped runtime operations.
- Hosted beta smoke script and manual GitHub Actions workflow.
- GitHub artifact attestations for release-candidate workflow artifacts.
- Safe aggregate API metrics endpoint and alerting runbook.
- Pilot report templates, anonymized examples, and report generator.
- Pilot issue templates and triage process.
- Design partner, manual invoicing, and pilot security FAQ docs.
- Docker stack smoke compose/script for API, web, worker, webhook, Postgres, and
  Redis with non-owner app DB role.
- API client coverage for supported beta endpoints plus OpenAPI alignment tests.

Remaining after Phase 9:

- Run the hosted smoke against the real hosted beta environment.
- Run the Docker stack smoke on a machine with Docker available.
- Incorporate real pilot repo findings into provider behavior and docs.
- Decide whether GitHub attestations plus checksums are enough, or add
  OS/package-manager signing.
- Add production dashboards/alerts in the actual hosting platform.
