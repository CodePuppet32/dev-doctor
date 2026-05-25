# DevDoctor

DevDoctor is a local-first developer environment health tool with an optional SaaS dashboard. The current target is concrete: make Node, Python, Docker Compose, Postgres, Redis, Git, monorepo, and env-file based repositories setup-clean for new developers and visible to platform teams without uploading secrets.

The CLI works offline, without login, and without remote execution. The optional SaaS control plane stores only sanitized, classified check results for organization-level setup health.

## Current Scope

- Go CLI for `init`, `check`, `fix`, `setup`, `login`, `sync`, and `ci validate`.
- Fastify API for orgs, projects, auth context, project tokens, config validation, check-run ingestion, and audit logs.
- BullMQ worker scaffold for async rollups and future integrations.
- Fastify webhook service scaffold for GitHub and Stripe entry points.
- Next.js dashboard shell for aggregate project health.
- Shared TypeScript packages for config schema, API types, sensitivity, telemetry, and fixer risk contracts.
- Built-in Python providers for runtime, virtual environment, package manager, pyproject, quality tooling, web frameworks, migrations, workspaces, and Dev Container detection.
- Controlled beta loop: optional sanitized CLI upload with hashed project tokens or CLI/device/browser login, Prisma-backed persistence, project health scoring, top failures, stack badges, dashboard filters, audit logs, aggregate-only Slack digest, hosted beta fail-closed checks, non-owner DB role enforcement, tenant-context Prisma execution, metrics, retention, and smoke scripts.

## Architecture

```text
Go CLI -> optional sanitized upload -> Fastify API -> PostgreSQL
                                      -> BullMQ/Redis worker
                                      -> Next.js dashboard
GitHub/Stripe webhooks -> webhook service -> BullMQ/Redis worker
```

Prisma is used for the database schema because the initial team-facing contract benefits from explicit model definitions, generated migrations, and readable schema review. PostgreSQL row-level security is planned from the start; see `docs/adr/ADR-006-multi-tenant-rls-strategy.md`.

## Local Setup

```bash
corepack enable
corepack prepare pnpm@9.15.4 --activate
pnpm install --frozen-lockfile
cp .env.example .env
docker compose -f infra/docker-compose.yml up -d
```

If `pnpm` is installed locally, use `pnpm install` instead of the `npx` form.

## Common Commands

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm validate
cd cli && go test ./...
make test
```

CLI development:

```bash
cd cli
go run ./cmd/devdoctor --help
go run ./cmd/devdoctor version
go run ./cmd/devdoctor doctor
go run ./cmd/devdoctor init
go run ./cmd/devdoctor init --stack python
go run ./cmd/devdoctor ci validate
go run ./cmd/devdoctor check --json --no-upload
go run ./cmd/devdoctor check --category python --provider python_runtime
DEVDOCTOR_API_URL=http://localhost:4000 DEVDOCTOR_ORG_ID=00000000-0000-4000-8000-000000000001 DEVDOCTOR_PROJECT_ID=00000000-0000-4000-8000-000000000101 DEVDOCTOR_PROJECT_TOKEN=ddp_... go run ./cmd/devdoctor check --upload
go run ./cmd/devdoctor login
go run ./cmd/devdoctor auth status
```

Service development:

```bash
pnpm --filter @devdoctor/api dev
pnpm --filter @devdoctor/web dev
pnpm --filter @devdoctor/worker dev
pnpm --filter @devdoctor/webhook dev
```

## Directory Structure

- `cli/`: Go CLI and local check/fix engine.
- `apps/api/`: Fastify SaaS API.
- `apps/web/`: Next.js dashboard.
- `apps/worker/`: BullMQ worker process.
- `apps/webhook/`: webhook receiver service.
- `packages/config-schema/`: TypeScript `.devdoctor.yml` contract.
- `packages/shared-types/`: shared enums and uploadable result types.
- `packages/api-client/`: small typed API client.
- `prisma/`: database schema and migration scaffold.
- `infra/`: local development infrastructure.
- `docs/`: architecture, security, telemetry, config, and ADRs.
- `docs/python-support.md`: Python provider support, checks, fix plans, and limitations.
- `examples/`: local demo projects for Node/Docker Compose, Python/uv, Python/Poetry, Python/pip, and mixed monorepos.

## MVP Demo

See `docs/demo.md`. The short path is:

```bash
docker compose -f infra/docker-compose.yml up -d
DATABASE_URL=postgresql://devdoctor:devdoctor@localhost:5432/devdoctor npx prisma migrate deploy --schema prisma/schema.prisma
TOKEN_HASH_SECRET=devdoctor-local-demo-token-hash-secret DATABASE_URL=postgresql://devdoctor:devdoctor@localhost:5432/devdoctor npx pnpm@9.15.4 db:seed
```

Then run the API, web app, build the CLI, and upload a sanitized report with `scripts/demo-upload.sh`.

## Controlled Beta Quickstart

```bash
pnpm db:test:up
pnpm db:test:migrate
TOKEN_HASH_SECRET=devdoctor-local-smoke-token-hash-secret DATABASE_URL=postgresql://devdoctor:devdoctor@localhost:55432/devdoctor pnpm db:seed
pnpm cli:build
scripts/smoke-beta.sh
```

For invite-only dashboard auth, configure `DEVDOCTOR_BETA_INVITE_CODE`, `DEVDOCTOR_BETA_INVITE_ORG_ID`, and `DEVDOCTOR_BETA_INVITE_ROLE=developer`, then visit `/login`.

## Security And Privacy Principles

- No remote execution on developer machines.
- `.devdoctor.yml` is a trust boundary.
- Repo-defined commands require developer consent.
- Structured `argv` commands are preferred over shell strings.
- Secret values, raw command output, and blocked evidence are not uploadable.
- Project tokens and CLI sessions are stored hashed, not plaintext.
- Every uploadable field has a sensitivity classification.
- SaaS data is org-scoped and designed for PostgreSQL RLS.
- Dashboard defaults to aggregate team/project data, not named developer views.

## Development Workflow

1. Update shared contracts first when adding statuses, risk levels, or sensitivity classes.
2. Add CLI and API validation before accepting new upload fields.
3. Add tests at the package/service boundary.
4. Keep repo-defined commands consent-gated and dry-run friendly.

## Documentation

Start with [docs/README.md](docs/README.md). The canonical docs are organized by:

- getting started and install paths;
- complete CLI command reference;
- `.devdoctor.yml` reference;
- provider reference;
- privacy/security model;
- dashboard, GitHub Action, Slack digest, API, and operations guides;
- troubleshooting and pilot/design-partner guides.

Run the lightweight docs sanity check with:

```bash
pnpm docs:check
```

## Testing

The intended local aggregate test command is:

```bash
pnpm validate
```

This runs the TypeScript validation path without requiring Make, Docker, or Postgres. Run `pnpm go:test` for the Go CLI when Go is installed. CI runs both paths plus the Postgres integration lane.

Postgres integration tests are opt-in:

```bash
pnpm db:test:up
pnpm db:test:migrate
pnpm test:postgres
```

See `docs/validation.md`, `docs/cli-distribution.md`, `docs/release-security.md`, `docs/deployment.md`, `docs/hosted-beta-deployment.md`, `docs/migration-runbook.md`, `docs/rollback-runbook.md`, `docs/auth.md`, `docs/project-tokens.md`, `docs/dashboard-filters.md`, `docs/postgres-integration-tests.md`, `docs/beta-smoke-test.md`, `docs/beta-onboarding.md`, `docs/privacy-for-developers.md`, `docs/admin-beta-guide.md`, `docs/rate-limiting.md`, `docs/rls-and-tenant-isolation.md`, `docs/api.md`, `docs/data-retention.md`, `docs/slack-digest.md`, `docs/real-repo-validation.md`, and `docs/operations.md` for beta usage details.

Phase 7B pilot adoption docs:

- `docs/ci-source-of-truth.md`
- `docs/github-action.md`
- `docs/slack-digest.md`
- `docs/commercial-beta-packaging.md`
- `docs/demo-script.md`
- `docs/pilot-demo-checklist.md`
- `docs/roi-one-pager.md`
- `docs/pilot-readiness-form.md`
- `docs/pilot-onboarding-checklist.md`
- `docs/pilot-support-runbook.md`
- `docs/beta-feedback-template.md`
- `docs/visual-qa-checklist.md`
- `docs/roadmap.md`
