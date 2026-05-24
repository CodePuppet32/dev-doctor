# Phase 7 Recommendations

Review date: 2026-05-18

Assumption: Phase 6 closes beta blockers for privacy, auth, CI, release packaging, and deployment readiness. Phase 7 should not start by adding more checks; it should make DevDoctor easier to adopt, distribute, and operate with pilot teams.

## Recommended Phase 7 Theme

Trusted team adoption.

The product should move from "beta-ready architecture" to "pilot teams can install it, run it in real repos, see useful team-level setup health, and give feedback without weakening local-first/privacy guarantees."

## Recommended Phase 7 Goals

1. Make CLI distribution boring and trustworthy.
2. Make hosted beta deployment repeatable.
3. Add GitHub PR check integration without remote execution.
4. Add Slack digest as an aggregate team summary, not developer surveillance.
5. Improve onboarding docs, landing page, and demo assets.
6. Build a pilot feedback loop with explicit privacy expectations.
7. Harden tenant isolation and operational controls after real beta usage.

## Phase 7B Progress

Status date: 2026-05-24.

- CLI distribution docs now include local-only, team-upload, CI install,
  checksum, upgrade, uninstall, and source install paths.
- CI release-candidate workflow now adds multi-OS CLI smoke and Docker image
  build smoke without publishing artifacts.
- GitHub Action MVP lives under `actions/devdoctor-check/` with examples in
  `examples/github-actions/`. It runs inside the runner and uploads only when a
  project token secret is configured.
- Slack digest is implemented as an aggregate-only preview generator and test
  target. Real Slack OAuth/install/send flow remains intentionally deferred.
- Landing page now leads with DevDoctor, local-first CLI, optional dashboard,
  supported stacks, pricing placeholders, privacy posture, FAQ, and pilot CTAs.
- Pilot onboarding, support, readiness, feedback, and visual QA docs now exist.
- Deployment preflight and retention dry-run scripts provide hosted beta
  practice without deleting data or deploying anywhere.

Remaining Phase 8 recommendations: Redis/edge shared rate limits, concrete RLS
policies with tenant-isolation DB tests, generated OpenAPI schemas, published
artifact execution smoke, signed provenance, and opt-in Slack send path.

## Adoption And Distribution Tasks

- Publish documented CLI artifacts for macOS, Linux, and Windows.
- Add checksum verification instructions for each platform.
- Add install paths:
  - direct archive download,
  - Homebrew tap plan,
  - shell installer plan,
  - PowerShell installer plan,
  - CI download example.
- Add `devdoctor doctor` troubleshooting docs for PATH, auth store, API URL, and project link.
- Add `devdoctor update` only after release channels are stable; do not build auto-update yet.
- Add first-run guide for:
  - local-only use,
  - optional upload with project token,
  - optional upload with CLI login,
  - CI use.
- Add compatibility table for supported OS/arch and package-manager/runtime coverage.

## Hosted Beta Deployment Tasks

- Create a minimal hosted deployment runbook:
  - Postgres,
  - Redis,
  - API,
  - dashboard,
  - worker,
  - webhook only if needed,
  - migration deploy,
  - health/readiness,
  - rollback.
- Add production env validation:
  - `DATABASE_URL`,
  - `REDIS_URL` when worker/rate-limits require it,
  - `TOKEN_HASH_SECRET`,
  - `DEVDOCTOR_WEB_URL`,
  - `DEVDOCTOR_API_URL`,
  - webhook secrets when webhook is enabled.
- Add Redis-backed rate limiting.
- Add backup/restore and migration forward-fix procedure.
- Add concrete RLS policies or document exactly why app-level scoping remains the beta control.
- Add smoke tests against a deployed beta environment.

## GitHub PR Check Tasks

Goal: show DevDoctor as a PR check that comments on setup health without ever running SaaS-supplied commands.

Recommended scope:

- GitHub Action runs the CLI inside the repository checkout.
- CLI runs `devdoctor ci validate` and `devdoctor check --json --no-upload` by default.
- Optional upload uses a project token stored in GitHub Actions secrets.
- The SaaS can display uploaded PR check-run data, but cannot send commands back to the runner.
- GitHub check output should include:
  - pass/fail summary,
  - failed check IDs,
  - safe recommendations,
  - link to dashboard if uploaded,
  - privacy note.
- Add examples for Node, Python, and mixed monorepo fixtures.

Do not build:

- SaaS-triggered remote execution.
- Cloud-hosted repository command execution.
- Automatic fix PRs.

## Slack Digest Tasks

Goal: send aggregate setup-health digests without naming or ranking developers.

Recommended scope:

- Weekly org/project digest.
- Top recurring failures by project/check.
- New failures since last digest.
- Projects with improving/worsening health.
- Links to dashboard project pages.
- Privacy footer stating that individual developer telemetry is not shown.

Implementation tasks:

- Define Slack installation model and org/project scope.
- Add worker job that reads aggregate metrics only.
- Add opt-in org setting.
- Add rate limits and unsubscribe path.
- Add tests proving no user/machine identifiers are included.

## Docs, Landing Page, And Demo Video Tasks

Docs:

- "Local-only quickstart" in under five minutes.
- "Team upload quickstart" with project token.
- "Hosted beta admin guide" with deployment and rollback.
- "Privacy payload reference" showing exactly what can and cannot upload.
- "Troubleshooting upload/auth" for project token, CLI session, org/project link, API URL.
- "Provider authoring quickstart" for future internal contributors.

Landing page:

- Lead with local-first developer environment health.
- Explain optional team dashboard without surveillance framing.
- Show supported stacks: Node, Python, Docker Compose, Postgres, Redis, Git, env files.
- Include a privacy-first architecture diagram.
- Include install and local-only commands.

Demo video:

- Start from a fresh repo checkout.
- Run `devdoctor init`.
- Run `devdoctor check --no-upload`.
- Show fix plan and risk classifications.
- Create project token.
- Upload sanitized run.
- Show dashboard health/top failures.
- Show audit log/token revoke.
- Explicitly show that env values/raw output are not uploaded.

## Pilot Onboarding Tasks

- Create a pilot readiness form:
  - repository stack,
  - OS mix,
  - package managers,
  - Docker usage,
  - privacy requirements,
  - whether upload is allowed,
  - CI provider.
- Create pilot onboarding checklist:
  - install CLI,
  - run local-only check,
  - review `.devdoctor.yml`,
  - confirm no secrets in payload preview,
  - create scoped project token,
  - run first upload,
  - verify dashboard,
  - revoke test token,
  - document feedback channel.
- Create support runbook:
  - common CLI failures,
  - auth failures,
  - upload 401/403/400,
  - dashboard empty states,
  - Postgres migration issues,
  - token rotation.

## Feedback Collection Tasks

- Add explicit beta feedback prompts in docs and dashboard.
- Capture feedback categories:
  - false positives,
  - missing checks,
  - confusing fix plans,
  - privacy concerns,
  - install friction,
  - dashboard usefulness,
  - CI integration needs.
- Add a lightweight feedback endpoint only if it does not collect sensitive repo data by default.
- Prefer GitHub Discussions/issues or a form for early pilots to avoid building product analytics too soon.

## Architecture Hardening Tasks

- Add server-owned org telemetry policy.
- Add RLS policies and non-owner DB integration tests.
- Add Redis-backed rate limits.
- Add API OpenAPI contract.
- Add background retention job with dry-run preview.
- Add keychain/DPAPI credential storage for CLI tokens.
- Add signed rule-pack design before third-party packs.
- Add provider compatibility conformance tests.

## What Not To Build Yet

- Remote command execution from SaaS.
- SaaS-supplied fix commands.
- Automatic dependency install/fix application.
- Individual developer ranking or productivity analytics.
- Full marketplace for third-party rule packs.
- Auto-update mechanism before release channels are mature.
- Billing or plan enforcement beyond placeholders.
- Deep GitHub bot automation that writes fixes.
- Slack interactive remediation commands.
- Browser-side collection of local machine data.

## Phase 7 Success Criteria

Phase 7 is successful when:

- A pilot developer can install the CLI from a release artifact and verify its checksum.
- A pilot team can deploy or use hosted beta from a written runbook.
- The CLI can run local-only checks in real repos without auth.
- Optional upload produces useful dashboard health without secrets or developer surveillance.
- GitHub PR check mode works as a local runner workflow.
- Slack digest, if enabled, is aggregate-only and privacy-reviewed.
- The team has pilot feedback with enough structure to choose Phase 8 priorities.

## Phase 8 Follow-Through

Status date: 2026-05-24.

The main Phase 7 recommendations now have Phase 8 hardening attached:

- CLI artifacts have checksum verification in release workflows and Linux
  archive execution smoke.
- Hosted beta requires Redis-backed API rate limits unless an explicit isolated
  memory override is set.
- Slack digest moved from preview-only to opt-in manual send with admin/owner
  authorization, rate limiting, audit logging, and aggregate-only payloads.
- Real repo validation has a local script and compatibility report template.
- Commercial beta packaging docs define design-partner scope without billing.

Continue to avoid remote execution, SaaS-supplied commands, auto-fix PRs,
marketplace, billing, enterprise SSO, Slack remediation commands, and developer
ranking.
