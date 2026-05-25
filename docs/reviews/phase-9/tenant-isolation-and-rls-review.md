# Phase 9 Tenant Isolation and RLS Review

## Summary

Tenant isolation is substantially implemented. App-level org/project authorization is present, tenant-owned Postgres tables have RLS policies, hosted runtime DB URL safety checks exist, and non-owner DB tests are present.

The current gate is proof, not design. The review could not run live Postgres integration tests locally because no Postgres service was available and Docker daemon was not running. Paid design partner and broader hosted beta should wait until the RLS/non-owner lane is green in CI and a hosted-like smoke environment has passed.

## Enforcement Verdict

| Question                                          | Verdict                                                                              |
| ------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Is RLS implemented for tenant-owned tables?       | Yes, based on migration review.                                                      |
| Is app-level authorization still present?         | Yes, based on route and authz review.                                                |
| Is non-owner hosted-like runtime enforced?        | Partly. Guards and tests exist, but live hosted proof was not verified in this pass. |
| Are background jobs fully proven under org scope? | No. Retention needs Phase 10 work.                                                   |
| Is this safe enough for controlled pilots?        | Conditional yes, with hosted smoke and CI RLS proof.                                 |
| Is this safe enough for broader hosted beta?      | No.                                                                                  |

## RLS Policies

Evidence:

- `prisma/migrations/0006_phase8_tenant_rls/migration.sql` defines tenant context helpers and enables RLS on tenant-owned tables.
- Policies cover organization/project/check-run/check-result/token/audit style tenant tables.
- `app.current_org_id` is used for tenant matching.
- `app.service_context` is used for service-level bypass.

Strengths:

- Tenant-owned tables are explicitly protected.
- The policy model matches app-level org/project boundaries.
- Phase 8/9 tests include non-owner role coverage.

Gaps:

- `app.service_context` is a custom session variable set by application code. This is acceptable only if application SQL execution is tightly controlled.
- No local live RLS execution was possible during this review.

## App-Level Org/Project Authorization

Evidence:

- `apps/api/src/lib/authz.ts` requires project membership or scoped project-token access.
- Upload uses `canUploadCheckRun`.
- Project reads use `canReadProject`.
- Token management is user-only through `canManageProjectTokens`.
- Slack send requires elevated org permission.

Verdict: strong for controlled beta.

Recommendation:

- Add explicit tests proving project tokens cannot read or manage unrelated project/org resources.

## Non-Owner DB Role Enforcement

Evidence:

- `apps/api/src/lib/store.ts` rejects obvious owner/admin/migration role names in production/hosted mode.
- It also rejects matching runtime and migration DB URLs.
- `apps/api/test/integration/postgres.test.ts` contains a hosted-like non-owner app-traffic test.

Gaps:

- Runtime guard is name/URL based. It catches common unsafe configurations but is not a cryptographic or database-native proof.
- This review did not run the Postgres test lane locally.

Recommendation:

- Keep the CI non-owner RLS lane required for release-candidate workflows.
- In Phase 10, run the hosted smoke against a real non-owner runtime URL and retain evidence in the pilot report.

## Migration/Admin DB Role Separation

Evidence:

- Deployment and preflight docs separate `DATABASE_URL` from migration/admin database credentials.
- `docker-compose.beta-smoke.yml` provisions separate owner, migrate, and app roles.
- `scripts/deployment-preflight.mjs` checks for role separation warnings/errors.

Gaps:

- The retention script role is not clearly documented as migration/admin/service or app role.

Recommendation:

- Document exactly which role runs migrations, app runtime, retention dry-run, retention execute, and schema checks.

## App Runtime DB URL Safety

Evidence:

- `assertRuntimeDatabaseUrlSafety` rejects owner/admin/migration-like runtime URLs outside local/test.
- `createDefaultStore` fails closed when persistence is required but `DATABASE_URL` is missing.

Verdict: good beta guard, not sufficient alone for public beta.

Recommendation:

- Add a startup log or readiness field that records a safe, redacted DB role classification.

## Tenant-Owned Table Coverage

Evidence:

- Tenant-owned entities include org/project/check run/check result/project token/audit style data.
- Global identity tables such as `users` and `cli_sessions` are intentionally not org-owned in the Prisma schema.

Risk:

- Global user/session tables must remain carefully route-scoped. A future account management feature could accidentally make them tenant-visible.

Recommendation:

- Maintain a tenant-owned table inventory in the RLS migration or ops docs.

## Prisma / RLS Interaction

Evidence:

- `PrismaStore.withOrgContext` sets `app.current_org_id`.
- `PrismaStore.withServiceContext` sets `app.service_context`.
- Most project/check-run/dashboard queries route through org context.

Risk:

- Direct Prisma use outside `PrismaStore` can bypass expected context setup or fail under RLS. `scripts/retention-dry-run.mjs` is the concrete example.

Recommendation:

- Add a code review rule and test helper that forbids tenant-table access without explicit org/service context.

## Background Job Org Context

Status: partial.

Evidence:

- Worker service currently starts queues and has limited tenant behavior.
- Retention is script-based and not clearly RLS-context aware.

Recommendation:

- Phase 10 should prove every background path is either non-tenant, service-context explicit, or org-context explicit.

## Retention Org Scope

Status: blocker.

Evidence:

- Retention script accepts optional org filtering.
- It deletes/counts check data directly through Prisma.
- It writes audit records after deletion.

Risk:

- Under non-owner RLS runtime, it may see no rows or fail; under owner/admin role, it bypasses RLS. Both outcomes need a deliberate design.

Recommendation:

- Split retention into a tested hosted service path or an explicit admin maintenance path with dry-run proof, confirmation, audit, and environment guardrails.

## Slack Digest Org Scope

Status: acceptable.

Evidence:

- Slack preview and send routes require org authorization.
- Digest input is gathered through store methods scoped to org/project context.
- Send is admin-gated and rate-limited.

Recommendation:

- Add a test proving one org cannot preview or send another org's digest by project ID guessing.

## Audit Log Org Scope

Status: acceptable with retention caveat.

Evidence:

- Audit access is admin-scoped.
- Audit records include org/project identifiers.

Risk:

- Retention audit writes need the same RLS role/context clarity as retention deletes.

## Tests Found

| Test area                         | Evidence                                     | Local status                     |
| --------------------------------- | -------------------------------------------- | -------------------------------- |
| Non-owner RLS                     | `apps/api/test/integration/postgres.test.ts` | Found, not run locally           |
| Hosted-like non-owner app traffic | `apps/api/test/integration/postgres.test.ts` | Found, not run locally           |
| API auth/upload tests             | `apps/api/test/api.test.ts`                  | Passed selected local Vitest run |
| Prisma schema validity            | `prisma/schema.prisma`                       | Passed local `prisma validate`   |

## Recommendations

1. Make the Postgres/RLS CI lane required for release candidates.
2. Add a hosted smoke evidence artifact showing the app used a non-owner DB role.
3. Fix retention role/context behavior before paid design partners.
4. Add a guardrail test for direct Prisma tenant-table access outside `PrismaStore` context helpers.
5. Defer deeper DB role hardening until after paid pilot readiness unless SQL injection or raw SQL exposure expands.
