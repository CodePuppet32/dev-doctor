# Architecture Risk Register

Review date: 2026-05-18

Severity values: `critical`, `high`, `medium`, `low`.

| Risk ID | Area | Description | Likelihood | Impact | Severity | Owner Suggestion | Mitigation | Phase To Address | Status |
|---|---|---|---|---|---|---|---|---|---|
| R-001 | Upload privacy | API accepts client-supplied `orgPolicy.telemetry`, allowing a token holder to opt into raw output or sensitive key names. | medium | very high | critical | API/security | Remove request-body policy, load server-owned org policy, add rejection tests. | Phase 6 | open |
| R-002 | Persistence | API falls back to memory store when `DATABASE_URL` is absent outside tests. | medium | very high | critical | API/platform | Fail closed in production/hosted modes; require explicit local memory mode. | Phase 6 | open |
| R-003 | Token security | Token HMAC uses a built-in default secret. | medium | very high | critical | API/security | Require `TOKEN_HASH_SECRET` outside test/local; add startup assertion. | Phase 6 | open |
| R-004 | Dashboard auth | Project token UI calls API directly from browser instead of same-origin session proxy. | high | high | high | Web | Use `/api/orgs/.../tokens` proxy routes and test cookie forwarding. | Phase 6 | open |
| R-005 | Release packaging | GoReleaser archive references missing `docs/cli-distribution.md`. | high | high | high | Release | Add distribution doc or remove archive reference; run release dry-run. | Phase 6 | open |
| R-006 | Browser beta auth | Shared invite code can create org membership and defaults to `maintainer`. | medium | high | high | API/product | Bind invites to email/org, reduce default role, audit failures. | Phase 6 | open |
| R-007 | Dashboard testing | Web package allows no tests, leaving auth/token/filter regressions invisible. | high | high | high | Web/QA | Add Vitest/route tests for login, apiGet, token manager, filters, empty states. | Phase 6 | open |
| R-008 | CI trust | Release dry-run is manual and Docker image smoke is not required. | medium | high | high | DevEx/release | Add required release/image smoke before beta tags or release candidates. | Phase 6 | open |
| R-009 | RLS enforcement | RLS is enabled in migrations but no policies enforce org scope; app checks are the real boundary. | medium | high | high | API/data | Keep app checks for beta, add RLS policy implementation and non-owner DB tests. | Phase 7 | open |
| R-010 | Rate limiting | Rate limit buckets are in-memory and not shared across replicas. | high | medium | medium | API/platform | Use Redis or edge rate limits for hosted beta. | Phase 6/7 | open |
| R-011 | Consent schema drift | TypeScript schema accepts `every_run`/`never`; Go consent model does not define them. | medium | medium | medium | CLI/config | Align enums and add cross-language config tests. | Phase 6 | open |
| R-012 | Command execution future risk | Consent policy exists, but no full execution engine exists beyond safe env copy; future wiring could bypass policy if not centralized. | medium | high | medium | CLI | Keep execution centralized behind `ConsentPolicy`; add tests before adding execution. | Phase 7 | open |
| R-013 | Upload metadata expectations | Branch, short commit, OS, and arch are uploaded, but docs may not fully enumerate them. | medium | medium | medium | CLI/docs | Document uploadable metadata and add payload golden tests. | Phase 6 | open |
| R-014 | Dashboard privacy drift | Product copy avoids surveillance, but future time-to-green or user/machine dimensions could drift into individual tracking. | medium | high | medium | Product/security | Require privacy review for any developer/user/machine-level dashboard dimensions. | Phase 7 | open |
| R-015 | Webhook security | GitHub webhook secret defaults to `devdoctor-local`; Stripe webhook is deferred and accepts requests. | medium | medium | medium | Webhook/security | Fail closed without secrets in hosted mode; keep Stripe disabled until verified. | Phase 7 | open |
| R-016 | Worker readiness | Worker queues are scaffolds and no health/readiness/close lifecycle is exposed. | medium | medium | medium | Worker/platform | Add readiness, graceful shutdown, queue error handling before enabling integrations. | Phase 7 | open |
| R-017 | Migration rollback | No rollback or forward-fix policy is documented. | medium | high | high | Data/release | Add migration release/rollback runbook and backup/restore procedure. | Phase 6 | open |
| R-018 | Hosted deployment | No complete hosted beta deployment guide was found. | high | high | high | Platform/docs | Document env vars, secrets, migrations, TLS, cookies, healthchecks, rollback. | Phase 6 | open |
| R-019 | CLI install path | CLI install/distribution docs are missing; local build script is developer-oriented. | high | medium | high | Release/docs | Add install docs for macOS/Linux/Windows with checksum verification. | Phase 6 | open |
| R-020 | Cross-platform confidence | CI smoke executes on Linux only; Windows/macOS artifacts are built but not executed. | medium | medium | medium | CLI/QA | Add matrix smoke for macOS and Windows before wider distribution. | Phase 7 | open |
| R-021 | Demo token | Seed uses deterministic demo project token. | medium | medium | medium | Product/docs | Keep demo-only, clearly label, and avoid hosted defaults. | Phase 6 | open |
| R-022 | Audit completeness | Audit logs cover key events but not all failures/admin mutations. | medium | medium | medium | API/security | Add failed beta login, org/project creation, membership mutation audit events. | Phase 6 | open |
| R-023 | Data volume | Check results store JSON evidence and result rows without retention cleanup. | medium | medium | medium | Data/platform | Add retention job after beta patterns are known; add volume tests. | Phase 7 | open |
| R-024 | Browser CSRF | Token proxy routes check `Origin`, but logout and beta login need explicit CSRF test coverage. | medium | medium | medium | Web/security | Add route tests and document CSRF policy. | Phase 6 | open |
| R-025 | Error leakage | Global error handler returns `error.message`, including validation details. | medium | low | low | API | Keep request IDs; sanitize production error messages if needed. | Phase 7 | open |
| R-026 | Rule pack trust | Signature verification is deferred; third-party/org-policy rule packs should not be active until signing policy exists. | low | high | medium | CLI/security | Keep third-party rule packs disabled/deferred; add signed manifest design later. | Phase 7 | open |
| R-027 | API OpenAPI contract | `/openapi.json` is a stub. | high | low | low | API/docs | Generate or document API contract before external integrators. | Phase 7 | open |
| R-028 | Product polish | Dashboard shows raw org/project IDs and some mojibaked separators in run detail/result list. | high | low | low | Web/product | Polish labels, encode text correctly, add visual QA. | Phase 6/7 | open |
