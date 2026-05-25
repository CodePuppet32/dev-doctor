# Phase 10 Recommendation

Recommended theme: **Paid Design Partner Launch**.

Rationale: DevDoctor is past pure MVP and close to controlled pilot readiness, but it is not yet safe to charge or expand broadly. Phase 10 should convert Phase 9's implemented surfaces into proven, supportable pilot operations.

## Goals

1. Prove one hosted beta environment end-to-end.
2. Prove Docker stack smoke in a real Docker runtime.
3. Fix retention role/context safety and env var drift.
4. Sanitize production API error responses.
5. Wire production alerting to a real monitoring route.
6. Capture release-candidate evidence for the exact pilot build.
7. Run 2-3 real anonymized repo validations.
8. Simplify pilot install, privacy, and support docs.
9. Keep dashboard aggregate/team-level.
10. Preserve local-first and no-remote-execution guarantees.

## Non-Goals

- No remote shell execution.
- No SaaS-supplied commands.
- No AI features.
- No new language providers.
- No second provider system.
- No automated fix PRs.
- No SaaS-triggered GitHub execution.
- No billing automation.
- No marketplace.
- No enterprise SSO/SAML/SCIM.
- No individual developer ranking or productivity analytics.

## Prioritized Tasks

| Priority | Task                                              | Acceptance Criteria                                                                                                                                             |
| -------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P0       | Run hosted beta smoke against a real environment. | `scripts/smoke-hosted-beta.sh` passes; evidence includes API/Web URLs, sanitized upload, audit canary absence, and CLI version.                                 |
| P0       | Run Docker stack smoke.                           | `scripts/docker-stack-smoke.sh` passes in CI or a known Docker host.                                                                                            |
| P0       | Fix retention hosted safety.                      | Dry-run and execute are tested under explicit role/context; env var naming is aligned; audit behavior is proven.                                                |
| P0       | Sanitize production API errors.                   | Production 500 responses are generic; logs retain diagnostics; regression test passes.                                                                          |
| P0       | Require release-candidate evidence.               | Exact pilot build has green release-candidate workflow, checksums, and attestation evidence.                                                                    |
| P1       | Wire alerts.                                      | Upload rejection, unknown token, rate limit, Slack failure, retention failure, DB/RLS failure, hosted smoke failure, and worker queue alerts route to an owner. |
| P1       | Produce real pilot reports.                       | At least 2-3 anonymized external or realistic partner repo reports exist with findings, false positives, support notes, and privacy outcome.                    |
| P1       | Simplify pilot docs.                              | One install page, one upload/privacy page, one support/SLA page, one "what DevDoctor will not do" page.                                                         |
| P1       | Add aggregate-only dashboard regression tests.    | Tests prove team dashboards do not rank individual developers or expose raw evidence.                                                                           |
| P2       | Improve artifact verification UX.                 | Pilot users have exact checksum/provenance verification steps per OS.                                                                                           |
| P2       | Add worker readiness signal.                      | Worker health is visible without log scraping.                                                                                                                  |

## What To Defer

- Public package-manager distribution.
- OS-specific code signing beyond the chosen pilot trust model.
- OIDC/SAML/SCIM.
- Automated billing.
- Marketplace.
- New provider families.
- AI-based recommendations.
- Auto-fix pull requests.
- Public self-serve onboarding.

## Success Criteria

Phase 10 is successful when:

- Internal demo remains green.
- Controlled pilot environment passes hosted smoke.
- Docker stack smoke passes.
- Release-candidate workflow is green for the pilot build.
- Retention dry-run and execute are proven safe in hosted-like conditions.
- Production error leakage is fixed.
- Alerts are routed and tested.
- At least 2 real anonymized repo validation reports exist.
- Pilot docs can be followed by a design partner with minimal synchronous support.
- No remote execution, SaaS command channel, individual ranking, billing automation, or new provider system is introduced.

## Recommended Launch Sequence

1. Close P0 safety and proof blockers.
2. Run one internal rehearsal using the same docs given to pilots.
3. Onboard one friendly design partner in local-only mode.
4. Enable optional upload after privacy review and hosted smoke.
5. Produce a compatibility report.
6. Repeat with 2-3 more teams.
7. Decide whether paid design partner scope is supportable.
