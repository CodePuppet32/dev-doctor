#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
API_URL="${DEVDOCTOR_API_URL:-http://localhost:4000}"
WEB_URL="${DEVDOCTOR_WEB_URL:-http://localhost:3000}"
DATABASE_URL="${DATABASE_URL:-postgresql://devdoctor:devdoctor@localhost:55432/devdoctor}"
TOKEN_HASH_SECRET="${TOKEN_HASH_SECRET:-devdoctor-local-smoke-token-hash-secret}"
ORG_ID="00000000-0000-4000-8000-000000000001"
NODE_PROJECT_ID="00000000-0000-4000-8000-000000000101"
PY_PROJECT_ID="00000000-0000-4000-8000-000000000102"
NODE_TOKEN="ddp_local_demo_token_please_rotate_1234567890abcdef"
API_PID=""

cleanup() {
  if [[ -n "$API_PID" ]]; then
    kill "$API_PID" >/dev/null 2>&1 || true
  fi
  if [[ -n "${WORKDIR:-}" && -d "$WORKDIR" ]]; then
    rm -rf "$WORKDIR"
  fi
}
trap cleanup EXIT

need() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "Missing required command: $1" >&2
    exit 2
  }
}

wait_for_api() {
  for _ in $(seq 1 60); do
    if curl -fsS "$API_URL/health" >/dev/null 2>&1; then
      return 0
    fi
    sleep 1
  done
  echo "API did not become healthy at $API_URL" >&2
  exit 1
}

need curl
need node
need pnpm
need go

cd "$ROOT"

if [[ "${DEVDOCTOR_SMOKE_START_SERVICES:-1}" == "1" ]]; then
  pnpm db:test:up
  pnpm db:test:migrate
fi

DATABASE_URL="$DATABASE_URL" TOKEN_HASH_SECRET="$TOKEN_HASH_SECRET" pnpm db:seed
pnpm cli:build
pnpm --filter @devdoctor/api build

if ! curl -fsS "$API_URL/health" >/dev/null 2>&1; then
  NODE_ENV=development \
    DEVDOCTOR_AUTH_MODE=development \
    DATABASE_URL="$DATABASE_URL" \
    TOKEN_HASH_SECRET="$TOKEN_HASH_SECRET" \
    DEVDOCTOR_WEB_URL="$WEB_URL" \
    DEVDOCTOR_API_URL="$API_URL" \
    pnpm --filter @devdoctor/api start &
  API_PID="$!"
fi
wait_for_api

WORKDIR="$(mktemp -d)"
mkdir -p "$WORKDIR/node" "$WORKDIR/python"
cp -R examples/node-docker-compose/. "$WORKDIR/node/"
cp -R examples/python-fastapi-uv/. "$WORKDIR/python/"

CLI="$ROOT/dist/devdoctor"
if [[ ! -x "$CLI" && -x "$ROOT/dist/devdoctor.exe" ]]; then
  CLI="$ROOT/dist/devdoctor.exe"
fi

(
  cd "$WORKDIR/node"
  "$CLI" init --stack node --overwrite
  SMOKE_SECRET_CANARY="devdoctor-should-not-upload" \
    DEVDOCTOR_API_URL="$API_URL" \
    DEVDOCTOR_ORG_ID="$ORG_ID" \
    DEVDOCTOR_PROJECT_ID="$NODE_PROJECT_ID" \
    DEVDOCTOR_PROJECT_TOKEN="$NODE_TOKEN" \
    "$CLI" check --json --upload || test "$?" -eq 1
)

PY_TOKEN="$(
  curl -fsS -X POST "$API_URL/v1/orgs/$ORG_ID/projects/$PY_PROJECT_ID/tokens" \
    -H "content-type: application/json" \
    -d '{"name":"smoke python upload","scopes":["check_run:write","project:read","project:health:read"],"expiresAt":null}' |
    node -e 'let body=""; process.stdin.on("data", c => body += c); process.stdin.on("end", () => console.log(JSON.parse(body).token.token));'
)"

(
  cd "$WORKDIR/python"
  "$CLI" init --stack python --overwrite
  SMOKE_SECRET_CANARY="devdoctor-should-not-upload" \
    DEVDOCTOR_API_URL="$API_URL" \
    DEVDOCTOR_ORG_ID="$ORG_ID" \
    DEVDOCTOR_PROJECT_ID="$PY_PROJECT_ID" \
    DEVDOCTOR_PROJECT_TOKEN="$PY_TOKEN" \
    "$CLI" check --json --upload --provider python_runtime || test "$?" -eq 1
)

curl -fsS "$API_URL/ready" >/dev/null
curl -fsS "$API_URL/v1/orgs/$ORG_ID/projects/$NODE_PROJECT_ID/health" >/dev/null
curl -fsS "$API_URL/v1/orgs/$ORG_ID/projects/$NODE_PROJECT_ID/top-failures" >/dev/null
curl -fsS "$API_URL/v1/orgs/$ORG_ID/projects/$NODE_PROJECT_ID/stack" >/dev/null

if curl -fsS "$API_URL/v1/orgs/$ORG_ID/projects/$NODE_PROJECT_ID/check-runs" | grep -q "devdoctor-should-not-upload"; then
  echo "Secret canary appeared in stored check-run data." >&2
  exit 1
fi

echo "Beta smoke test passed."
echo "Dashboard: $WEB_URL/orgs/$ORG_ID/projects/$NODE_PROJECT_ID"
