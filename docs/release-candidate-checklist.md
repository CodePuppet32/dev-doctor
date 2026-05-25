# Release Candidate Checklist

Use this checklist before any paid design-partner pilot build.

| Gate                             | Required Evidence                                    | Status |
| -------------------------------- | ---------------------------------------------------- | ------ |
| CI green                         | Current default CI workflow URL.                     |        |
| Go tests                         | `cd cli && go test ./...` or CI equivalent.          |        |
| pnpm tests                       | `pnpm lint`, `typecheck`, `test`, and `build`.       |        |
| Postgres/RLS tests               | `RUN_POSTGRES_TESTS=1 pnpm test:postgres`.           |        |
| Docker stack smoke               | `scripts/docker-stack-smoke.sh` run URL/log.         |        |
| Hosted beta smoke                | `scripts/smoke-hosted-beta.sh` run URL/log.          |        |
| Release dry-run                  | `pnpm release:cli:dry-run` or workflow result.       |        |
| Checksums                        | `checksums.txt` verified for every archive.          |        |
| GitHub artifact attestation      | `gh attestation verify` output for pilot archives.   |        |
| Install script test              | macOS/Linux shell and Windows PowerShell paths.      |        |
| CLI smoke on macOS/Linux/Windows | `devdoctor version`, `doctor`, `check --no-upload`.  |        |
| Changelog                        | Pilot-visible changes and known limitations updated. |        |
| Known limitations                | No public/self-serve/signing overclaims.             |        |
| Rollback plan                    | CLI and hosted rollback owners identified.           |        |
| Support owner                    | Pilot support SLA owner assigned.                    |        |

Do not mark a release candidate ready for paid design partners until Docker and
hosted smoke proof both exist for the exact build or environment under review.
