# Demo

## Start infrastructure

```bash
docker compose -f infra/docker-compose.yml up -d
DATABASE_URL=postgresql://devdoctor:devdoctor@localhost:5432/devdoctor npx prisma migrate deploy --schema prisma/schema.prisma
TOKEN_HASH_SECRET=devdoctor-local-demo-token-hash-secret DATABASE_URL=postgresql://devdoctor:devdoctor@localhost:5432/devdoctor npx pnpm@9.15.4 db:seed
```

## Start services

```bash
TOKEN_HASH_SECRET=devdoctor-local-demo-token-hash-secret DEVDOCTOR_AUTH_MODE=development DEVDOCTOR_API_STORE=prisma DATABASE_URL=postgresql://devdoctor:devdoctor@localhost:5432/devdoctor npx pnpm@9.15.4 --filter @devdoctor/api dev
DEVDOCTOR_API_URL=http://localhost:4000 npx pnpm@9.15.4 --filter @devdoctor/web dev
```

## Build and upload with the CLI

```bash
cd cli
go build -o devdoctor ./cmd/devdoctor
cd ..
DEVDOCTOR_CLI_BIN="$PWD/cli/devdoctor" ./scripts/demo-upload.sh
```

The seed prints a local beta `ddp_` project token and stores only its hash in Postgres. The demo upload script uses the deterministic local token unless `DEVDOCTOR_PROJECT_TOKEN` is already set.

Open `http://localhost:3000/orgs/00000000-0000-4000-8000-000000000001`.

## Examples

Fixtures live under `examples/`:

- `node-docker-compose`
- `python-fastapi-uv`
- `python-django-poetry`
- `python-pip-flask`
- `mixed-monorepo`
