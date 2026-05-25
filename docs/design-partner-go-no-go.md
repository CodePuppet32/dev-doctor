# Design Partner Go / No-Go

Use this gate before accepting the first paid design-partner pilot.

| Criterion                     | Required Before Paid Pilot                                         | Status |
| ----------------------------- | ------------------------------------------------------------------ | ------ |
| Hosted smoke proof            | `scripts/smoke-hosted-beta.sh` passed for the pilot environment.   |        |
| Docker stack smoke proof      | `scripts/docker-stack-smoke.sh` passed in CI or known Docker host. |        |
| Retention/RLS proof           | Postgres/RLS lane passed, including org-scoped retention execute.  |        |
| Production error sanitization | API error tests passed and docs updated.                           |        |
| Alert route                   | Webhook configured and `pnpm alerts:test` succeeded.               |        |
| Release candidate             | `docs/release-candidate-checklist.md` complete for exact build.    |        |
| Pilot report                  | At least one real or partner-like repo report reviewed.            |        |
| Security review               | Security/privacy review has no open paid-pilot blocker.            |        |
| Support owner                 | Named owner and `docs/pilot-support-sla.md` shared.                |        |
| Rollback plan                 | Hosted rollback and CLI rollback owner identified.                 |        |
| Artifact verification         | Checksum and attestation verification evidence captured.           |        |
| Commercial scope              | Manual invoice/SOW only; no self-serve billing claim.              |        |

No-go if any of these are true:

- Hosted smoke has not actually run for the environment.
- Docker stack smoke has not run for the build or deployable image set.
- Retention execute is unproven under the intended DB role/context.
- Alerts are only documented and no test alert was received.
- Release artifacts cannot be verified by checksum and documented provenance.
- Support owner, response windows, or deletion/offboarding owner are missing.
- The sales motion implies public beta, enterprise SSO, billing automation,
  remote execution, automatic fix PRs, or individual developer analytics.

Current Phase 10A target: move from conditional controlled pilot to ready for
the first paid design-partner pilot only after the blank status cells above are
filled with dated evidence.
