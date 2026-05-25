# Validation

DevDoctor validation is pnpm-first. Make remains a convenience wrapper, not a requirement.

## Toolchain

- Node: see `.node-version`
- pnpm: pinned by `packageManager` in `package.json`
- Go: see `cli/go.mod` and `.tool-versions`

Use Corepack when pnpm is not already installed:

```bash
corepack enable
corepack prepare pnpm@9.15.4 --activate
pnpm install --frozen-lockfile
```

The `npx` equivalent is:

```bash
npx pnpm@9.15.4 install --frozen-lockfile
```

## Local Commands

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm prettier:check
pnpm prisma:validate
pnpm validate
```

Go validation:

```bash
pnpm go:test
pnpm cli:build
dist/devdoctor version
```

Make wrappers are available for Unix-like environments:

```bash
make test
make validate
```

Windows users can run the pnpm scripts directly in PowerShell. Do not rely on Make.

## CI Commands

CI runs:

- `pnpm install --frozen-lockfile`
- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm build`
- `pnpm prettier:check`
- `pnpm prisma:validate`
- `cd cli && go test ./...`
- CLI smoke commands against temporary Node and Python fixtures
- Prisma migrations against a fresh Postgres service container
- `RUN_POSTGRES_TESTS=1 pnpm test:postgres`
- Redis-backed rate limiter tests in the TypeScript unit lane
- RLS non-owner role tests in the Postgres integration lane
- Hosted beta smoke with `pnpm smoke:hosted-beta`
- Docker runtime stack smoke with `pnpm smoke:docker-stack`
- CLI smoke on Ubuntu, macOS, and Windows
- Release dry-run checksum verification and Linux archive execution smoke

## Phase 8 Manual Checks

```bash
pnpm retention:dry-run
pnpm deployment:preflight
pnpm pilot:validate
node scripts/preview-slack-digest.mjs
```

Use `pnpm retention:execute` only after reviewing the dry run and confirming the
target `DATABASE_URL`.

## Restricted Cache Directories

Set writable cache paths when a sandboxed or corporate environment blocks default locations:

```bash
PNPM_STORE_DIR=.pnpm-store pnpm install --frozen-lockfile
TURBO_CACHE_DIR=.turbo pnpm build
GOCACHE=.cache/go-build GOMODCACHE=.cache/go-mod pnpm go:test
PRISMA_ENGINES_CACHE_DIR=.cache/prisma pnpm prisma:validate
```

PowerShell:

```powershell
$env:PNPM_STORE_DIR = ".pnpm-store"
$env:TURBO_CACHE_DIR = ".turbo"
$env:GOCACHE = ".cache\go-build"
$env:GOMODCACHE = ".cache\go-mod"
```

## Troubleshooting

- Missing Go: install Go 1.22 or rely on the CI Go CLI job for source-of-truth validation.
- Missing Make: run the pnpm scripts directly.
- Missing npx: enable Corepack and run `pnpm` directly.
- pnpm not installed: run `corepack enable` and `corepack prepare pnpm@9.15.4 --activate`.
- Port 5432 in use: use `pnpm db:test:up`; it defaults the test compose project to host port `55432`.
- Prisma connection failure: confirm `DATABASE_URL` points at a running database, then run `pnpm db:test:migrate`.
