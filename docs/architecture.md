# Architecture

DevDoctor uses a local-first CLI with an optional SaaS control plane. The CLI owns local detection, check execution, fix planning, dry-run previews, and safe/confirmed local fixes. The SaaS receives sanitized, sensitivity-classified check results for aggregate team/project views.

```mermaid
flowchart LR
  Dev["Developer machine"] --> CLI["Go CLI"]
  CLI --> Local["Local checks and fix plans"]
  CLI -. "sanitized upload only" .-> API["Fastify API"]
  API --> PG["PostgreSQL"]
  API --> Redis["Redis/BullMQ"]
  Redis --> Worker["Worker rollups"]
  Webhook["Webhook service"] --> Redis
  Web["Next.js dashboard"] --> API
```

## Check Run Flow

1. CLI loads `.devdoctor.yml`.
2. CLI validates schema and trust-boundary rules.
3. CLI runs local checks without requiring network or login.
4. CLI classifies all evidence by sensitivity.
5. CLI prints terminal or JSON output.
6. If reporting is enabled or `--upload` is passed, CLI uploads only permitted evidence.
7. API validates tenant route scope, payload shape, and sensitivity classes.
8. API persists check runs and results through Prisma/Postgres when `DATABASE_URL` is configured.
9. Dashboard pages query project health, stack tags, recent runs, and top failures.

## Config Validation Flow

1. User or CI submits `.devdoctor.yml`.
2. API validates through `@devdoctor/config-schema`.
3. Unknown top-level fields fail unless they use `x-*`.
4. Unknown check IDs fail.
5. Shell commands must be explicit.

The API uses a store abstraction: tests use memory, while local/demo runtime uses Prisma/Postgres when `DATABASE_URL` is configured. Prisma owns organizations, projects, check runs, check results, stack tags, and tenant fields. Phase 8 adds concrete Postgres RLS policies; Phase 9 adds runtime tenant context and hosted non-owner DB role guards. Hosted deployments must still prove the target environment with the smoke flow before claiming production enforcement.

## Hosted Controls

- Redis-backed rate limiting protects auth, token failure, upload, project-token, and Slack send surfaces across API replicas.
- `/openapi.json` documents supported beta API paths only.
- Retention is dry-run-first and deletes check-run data only after typed confirmation.
- Slack digest delivery is opt-in, admin-triggered, aggregate-only, and audited.
- `/metrics` exposes safe aggregate counters behind a hosted metrics token.
