# CI Source Of Truth

DevDoctor treats CI as the release gate for toolchains that may be missing on a
Windows workstation. Local validation is useful, but beta tags require the
GitHub Actions lanes below to pass.

## Required Beta Jobs

- `.github/workflows/ci.yml`
  - pnpm install with `--frozen-lockfile`
  - lint, typecheck, tests, build, Prettier, and Prisma schema validation
  - Go tests and Go CLI build
  - CLI smoke: `--help`, `--version`, `version --json`, `init`, `init --stack python`, `ci validate --json`, `check --json --no-upload`
  - Postgres and Redis services
  - Prisma `migrate deploy`
  - Postgres integration tests
- `.github/workflows/release-dry-run.yml`
  - GoReleaser snapshot build
  - release archive and checksum verification
  - runs manually and on `beta-*` tags/branches
- `.github/workflows/release-candidate.yml`
  - GoReleaser dry run
  - Linux/macOS/Windows CLI execution smoke
  - API, web, and worker Docker image builds

## Local Reproduction

```bash
npx pnpm@9.15.4 install --frozen-lockfile
npx pnpm@9.15.4 validate:ci
cd cli && go test ./...
npx pnpm@9.15.4 db:test:up
npx pnpm@9.15.4 db:test:migrate
RUN_POSTGRES_TESTS=1 DATABASE_URL=postgresql://devdoctor:devdoctor@localhost:55432/devdoctor npx pnpm@9.15.4 test:postgres
npx pnpm@9.15.4 release:cli:dry-run
```

## Missing Local Toolchains

- Missing `pnpm`: use `npx pnpm@9.15.4 ...`.
- Missing Go: rely on CI `go-cli` and `release-candidate` CLI smoke.
- Missing Make: use package scripts; `make test` is convenience only.
- Missing Docker/Postgres: rely on CI `postgres-integration`, then run locally when Docker is available.
- Missing Corepack: use `npx pnpm@9.15.4` instead of global pnpm.

## Required For Beta Tags

A beta tag should not be cut unless CI, release dry-run, release-candidate, and
Postgres integration jobs pass. Release dry-run does not publish artifacts; it
proves the artifacts and checksums are buildable before a separate publish step
is approved.
