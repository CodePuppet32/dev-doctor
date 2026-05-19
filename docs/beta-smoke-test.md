# Beta Smoke Test

The smoke test proves the controlled beta loop with real Postgres-backed data.

## Run

```bash
pnpm install --frozen-lockfile
scripts/smoke-beta.sh
```

Defaults:

- Postgres host port: `55432`
- Redis host port: `56379`
- API: `http://localhost:4000`
- Web: `http://localhost:3000`

The script:

1. Starts test Postgres/Redis unless `DEVDOCTOR_SMOKE_START_SERVICES=0`.
2. Runs migrations.
3. Seeds demo org/project data.
4. Builds the CLI.
5. Starts the API if `/health` is not already reachable.
6. Runs and uploads a Node/Docker Compose check.
7. Creates a scoped token and uploads a Python check.
8. Queries readiness, health, top failures, stack, and check-run endpoints.
9. Revokes the Python project token.
10. Verifies the revoked token fails with HTTP 401.
11. Queries audit logs for upload, token revoke, and failed token auth events.
12. Checks that a secret canary is not returned in stored check-run data.
13. Prints the dashboard URL.

PowerShell setup helper:

```powershell
.\scripts\smoke-beta.ps1
```

The PowerShell helper prepares services, migrations, seed data, and CLI build. The full upload path is currently implemented in the bash smoke script.
