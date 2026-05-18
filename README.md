# DevDoctor

DevDoctor is a local-first developer environment health tool. The current target is concrete: make Node, Python, Docker Compose, Postgres, Redis, Git, and env-file based repositories setup-clean for new developers.

The CLI works offline, without login, and without remote execution. The optional SaaS control plane stores only sanitized, classified check results for organization-level setup health.

## MVP Scope

- Go CLI for `init`, `check`, `fix`, `setup`, `login`, `sync`, and `ci validate`.
- Fastify API for orgs, projects, config validation, check-run ingestion, and audit placeholders.
- BullMQ worker scaffold for async rollups and future integrations.
- Fastify webhook service scaffold for GitHub and Stripe entry points.
- Next.js dashboard shell for aggregate project health.
- Shared TypeScript packages for config schema, API types, sensitivity, telemetry, and fixer risk contracts.
- Built-in Python providers for runtime, virtual environment, package manager, pyproject, quality tooling, web frameworks, migrations, workspaces, and Dev Container detection.
- Phase 4 MVP loop: optional sanitized CLI upload, Prisma-backed check-run persistence, project health scoring, top failures, stack badges, and demo fixtures.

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
npx pnpm@9.15.4 install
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
cd cli && go test ./...
make test
```

CLI development:

```bash
cd cli
go run ./cmd/devdoctor --help
go run ./cmd/devdoctor init
go run ./cmd/devdoctor init --stack python
go run ./cmd/devdoctor ci validate
go run ./cmd/devdoctor check --json --no-upload
go run ./cmd/devdoctor check --category python --provider python_runtime
DEVDOCTOR_API_URL=http://localhost:4000 DEVDOCTOR_ORG_ID=00000000-0000-4000-8000-000000000001 DEVDOCTOR_PROJECT_ID=00000000-0000-4000-8000-000000000101 DEVDOCTOR_PROJECT_TOKEN=dev-local-token go run ./cmd/devdoctor check --upload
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
DATABASE_URL=postgresql://devdoctor:devdoctor@localhost:5432/devdoctor npx pnpm@9.15.4 db:seed
```

Then run the API, web app, build the CLI, and upload a sanitized report with `scripts/demo-upload.sh`.

## Security And Privacy Principles

- No remote execution on developer machines.
- `.devdoctor.yml` is a trust boundary.
- Repo-defined commands require developer consent.
- Structured `argv` commands are preferred over shell strings.
- Secret values, raw command output, and blocked evidence are not uploadable.
- Every uploadable field has a sensitivity classification.
- SaaS data is org-scoped and designed for PostgreSQL RLS.
- Dashboard defaults to aggregate team/project data, not named developer views.

## Development Workflow

1. Update shared contracts first when adding statuses, risk levels, or sensitivity classes.
2. Add CLI and API validation before accepting new upload fields.
3. Add tests at the package/service boundary.
4. Keep repo-defined commands consent-gated and dry-run friendly.

## Testing

The intended aggregate test command is:

```bash
make test
```

This delegates to `pnpm test` for TypeScript workspaces and `go test ./...` for the CLI.
