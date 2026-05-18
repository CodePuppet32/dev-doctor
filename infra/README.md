# DevDoctor Local Infrastructure

The local compose stack provides PostgreSQL and Redis only.

```bash
docker compose -f infra/docker-compose.yml up -d
docker compose -f infra/docker-compose.yml down
```

No production Terraform is included yet. Production infrastructure should add:

- managed PostgreSQL with RLS policies enabled per tenant-owned table;
- managed Redis for BullMQ queues;
- secret management for integration tokens;
- audit log retention and export controls;
- signed release artifact storage for the CLI.
