#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "1. Start Postgres/Redis: docker compose -f infra/docker-compose.yml up -d"
echo "2. Apply migrations: DATABASE_URL=postgresql://devdoctor:devdoctor@localhost:5432/devdoctor npx prisma migrate deploy --schema prisma/schema.prisma"
echo "3. Seed demo data: DATABASE_URL=postgresql://devdoctor:devdoctor@localhost:5432/devdoctor npx pnpm@9.15.4 db:seed"
echo "4. Start API: DEVDOCTOR_AUTH_MODE=development DEVDOCTOR_API_STORE=prisma DATABASE_URL=postgresql://devdoctor:devdoctor@localhost:5432/devdoctor npx pnpm@9.15.4 --filter @devdoctor/api dev"
echo "5. Start web: DEVDOCTOR_API_URL=http://localhost:4000 NEXT_PUBLIC_DEVDOCTOR_API_URL=http://localhost:4000 npx pnpm@9.15.4 --filter @devdoctor/web dev"
echo "6. Build CLI: cd cli && go build -o devdoctor ./cmd/devdoctor"
echo "7. Upload a run: $ROOT_DIR/scripts/demo-upload.sh"
