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
