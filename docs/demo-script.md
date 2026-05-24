# Demo Script

## Setup

| Step             | Command / Action                                           | Proof                       |
| ---------------- | ---------------------------------------------------------- | --------------------------- |
| Build CLI        | `pnpm cli:build`                                           | `dist/devdoctor` exists     |
| Start infra      | `pnpm db:test:up`                                          | Postgres/Redis healthy      |
| Apply migrations | `pnpm db:test:migrate`                                     | migration deploy succeeds   |
| Seed beta data   | `pnpm db:seed` with `DATABASE_URL` and `TOKEN_HASH_SECRET` | org/project/token available |

## Local-First Flow

1. Open a fixture repo.
2. Run `devdoctor init --stack python`.
3. Run `devdoctor ci validate --json`.
4. Run `devdoctor check --json --no-upload`.
5. Show that no login, network, project token, or SaaS dashboard is required.

## Optional Upload Flow

1. Set `DEVDOCTOR_API_URL`, `DEVDOCTOR_ORG_ID`, `DEVDOCTOR_PROJECT_ID`, and
   `DEVDOCTOR_PROJECT_TOKEN`.
2. Run `devdoctor check --upload`.
3. Show project health, top failures, stack tags, and run detail in dashboard.
4. Show audit logs and token revoke.

## Slack Digest Flow

1. Preview digest through `/v1/orgs/{orgId}/slack/digest/preview`.
2. Enable mock or webhook delivery explicitly.
3. Send digest.
4. Show aggregate-only content and privacy footer.

## Close

State the boundaries clearly: no remote shell, no SaaS-supplied commands, no
automatic fix PRs, no billing, and no developer ranking.
