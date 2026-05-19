# Beta Onboarding

DevDoctor checks local development setup health for Node, Python, Docker Compose, env files, Postgres, Redis, and Git. The CLI works locally without SaaS login.

## What DevDoctor Does Not Do

- No remote shell execution
- No SaaS-supplied commands
- No AI features
- No plugin marketplace
- No billing or enterprise SSO in this phase

## Install

From source:

```bash
pnpm install --frozen-lockfile
pnpm cli:build
```

From an archive, see `docs/cli-distribution.md`.

Verify:

```bash
devdoctor version
devdoctor --help
```

## Local-Only Use

```bash
devdoctor init
devdoctor check --no-upload
devdoctor ci validate --json
```

Upload is optional and disabled unless configured or requested with `--upload`.

## Login And Link

CLI beta login:

```bash
devdoctor login --api-url https://api.example.com
devdoctor auth status
devdoctor orgs list
devdoctor projects list
devdoctor project link
```

Dashboard beta login uses an invite code and HTTP-only browser session cookie.

## Project Tokens

Create tokens in project settings or through the API. The full token is shown once. Revoke unused tokens from the same settings page.

CLI upload with a project token:

```bash
DEVDOCTOR_PROJECT_TOKEN=ddp_... DEVDOCTOR_ORG_ID=... DEVDOCTOR_PROJECT_ID=... devdoctor check --upload
```

## Dashboard

The dashboard shows aggregate project health, top failures, stack tags, filtered check runs, project tokens, and audit logs for admins.

## Troubleshooting

- `UNAUTHORIZED`: login expired, missing token, or revoked token.
- `FORBIDDEN`: user or token is outside the org/project scope.
- `FORBIDDEN_SENSITIVITY`: upload contained blocked evidence.
- `RATE_LIMITED`: wait for the retry-after window and try again.
- Local-only users can always run `devdoctor check --no-upload`.
