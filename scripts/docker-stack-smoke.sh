#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="${DEVDOCTOR_BETA_SMOKE_COMPOSE_FILE:-$ROOT/docker-compose.beta-smoke.yml}"
PROJECT="${DEVDOCTOR_BETA_SMOKE_PROJECT:-devdoctor_beta_smoke}"
API_URL="${DEVDOCTOR_BETA_SMOKE_API_URL:-http://localhost:${DEVDOCTOR_BETA_SMOKE_API_PORT:-14080}}"
WEB_URL="${DEVDOCTOR_BETA_SMOKE_WEB_URL:-http://localhost:${DEVDOCTOR_BETA_SMOKE_WEB_PORT:-13080}}"
WEBHOOK_URL="${DEVDOCTOR_BETA_SMOKE_WEBHOOK_URL:-http://localhost:${DEVDOCTOR_BETA_SMOKE_WEBHOOK_PORT:-14100}}"
ORG_ID="${DEVDOCTOR_SMOKE_ORG_ID:-00000000-0000-4000-8000-000000000101}"
PROJECT_ID="${DEVDOCTOR_SMOKE_PROJECT_ID:-00000000-0000-4000-8000-000000000102}"
PROJECT_TOKEN="${DEVDOCTOR_SMOKE_PROJECT_TOKEN:-ddp_smoke_project_token_000000000000000000000000}"
ADMIN_TOKEN="${DEVDOCTOR_SMOKE_ADMIN_TOKEN:-ddc_smoke_admin_token_000000000000000000000000}"
METRICS_TOKEN="${DEVDOCTOR_SMOKE_METRICS_TOKEN:-smoke-metrics-token}"
DRY_RUN="${DEVDOCTOR_SMOKE_DRY_RUN:-0}"
SECRET_CANARY="devdoctor-docker-smoke-secret-canary"
RUN_ID="docker-smoke-$(date -u +%Y%m%d%H%M%S)"
PASSED_STEPS=()

need() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "Missing required command: $1" >&2
    exit 2
  }
}

redacted() {
  sed -E \
    -e 's/(Bearer )[A-Za-z0-9_./:+-]+/\1[redacted]/g' \
    -e 's/dd[cp]_[A-Za-z0-9_./:+-]+/[redacted-token]/g' \
    -e "s/${SECRET_CANARY}/[redacted-canary]/g"
}

pass_step() {
  PASSED_STEPS+=("$1")
  echo "pass: $1"
}

cleanup() {
  if [[ "${DEVDOCTOR_BETA_SMOKE_KEEP_RUNNING:-0}" != "1" ]]; then
    docker compose -p "$PROJECT" -f "$COMPOSE_FILE" down -v --remove-orphans >/dev/null 2>&1 || true
  fi
}

send_smoke_alert() {
  if [[ "${DEVDOCTOR_ALERTS_ENABLED:-false}" != "true" || -z "${DEVDOCTOR_ALERT_WEBHOOK_URL:-}" ]]; then
    return 0
  fi
  node -e "
const payload = {
  service: 'devdoctor',
  event: 'docker_stack_smoke_failure',
  severity: 'critical',
  source: 'scripts.docker-stack-smoke',
  message: 'Docker stack smoke failed.',
  metadata: { project: process.env.PROJECT_NAME || 'devdoctor_beta_smoke' },
  createdAt: new Date().toISOString()
};
fetch(process.env.DEVDOCTOR_ALERT_WEBHOOK_URL, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(payload)
}).catch(() => {});
" >/dev/null 2>&1 || true
}

on_error() {
  local line="$1"
  echo "Docker stack smoke failed at line $line." >&2
  echo "Passed steps: ${PASSED_STEPS[*]:-(none)}" >&2
  send_smoke_alert
  cleanup
}

wait_for() {
  local url="$1"
  local name="$2"
  for _ in $(seq 1 90); do
    if curl -fsS "$url" >/dev/null 2>&1; then
      pass_step "$name"
      return 0
    fi
    sleep 2
  done
  echo "$name did not become ready at $url" >&2
  docker compose -p "$PROJECT" -f "$COMPOSE_FILE" ps >&2 || true
  docker compose -p "$PROJECT" -f "$COMPOSE_FILE" logs --tail=120 api web worker webhook 2> >(redacted >&2) >&2 || true
  exit 1
}

request() {
  local method="$1"
  local url="$2"
  local token="${3:-}"
  local body="${4:-}"
  local output
  local status
  local headers=(-H "accept: application/json")
  if [[ -n "$token" ]]; then
    headers+=(-H "authorization: Bearer $token")
  fi
  if [[ -n "$body" ]]; then
    headers+=(-H "content-type: application/json")
  fi
  output="$(mktemp)"
  status="$(
    curl -sS -o "$output" -w "%{http_code}" -X "$method" "${headers[@]}" \
      ${body:+--data-binary "$body"} "$url" 2> >(redacted >&2)
  )"
  if [[ "$status" -lt 200 || "$status" -ge 300 ]]; then
    echo "Request failed: $method $url HTTP $status" >&2
    redacted <"$output" >&2
    rm -f "$output"
    exit 1
  fi
  cat "$output"
  rm -f "$output"
}

json_value() {
  node -e "
let data = '';
process.stdin.on('data', (chunk) => (data += chunk));
process.stdin.on('end', () => {
  const parsed = JSON.parse(data);
  const path = process.argv[1].split('.');
  let value = parsed;
  for (const part of path) value = value && value[part];
  if (value === undefined || value === null) process.exit(1);
  console.log(String(value));
});
" "$1"
}

smoke_payload() {
  node -e "
const now = new Date().toISOString();
console.log(JSON.stringify({
  runId: process.env.RUN_ID,
  source: 'ci',
  runType: 'check',
  projectSlug: 'smoke-project',
  configVersion: 1,
  cliVersion: 'docker-smoke',
  os: 'linux',
  arch: 'x64',
  startedAt: now,
  completedAt: now,
  providers: [{ id: 'node', type: 'language_runtime', version: '0.1.0' }],
  rulePacks: [{ id: 'devdoctor.node', version: '0.1.x', publisher: 'devdoctor', source: 'builtin', signatureRequired: false }],
  capabilities: ['process.exec.read_only'],
  summary: { pass: 1, fail: 1, skip: 0, error: 0, not_applicable: 0 },
  results: [
    {
      checkId: 'node.version',
      providerId: 'node',
      providerType: 'language_runtime',
      category: 'runtime',
      status: 'pass',
      severity: 'info',
      message: 'node version satisfies config',
      evidence: [{ key: 'node_version_found', value: '22.0.0', sensitivity: 'repo_metadata', uploadableByDefault: true }]
    },
    {
      checkId: 'env.required',
      providerId: 'env_files',
      providerType: 'environment',
      category: 'environment',
      status: 'fail',
      severity: 'error',
      message: 'missing env',
      fixAvailable: true,
      fixRisk: 'manual_only',
      evidence: [{ key: 'missing_key_count', value: 1, sensitivity: 'repo_metadata', uploadableByDefault: true }]
    }
  ]
}));
"
}

need docker
need curl
need node

cd "$ROOT"
trap 'on_error "$LINENO"' ERR

echo "DevDoctor Docker stack smoke"
echo "- compose: $COMPOSE_FILE"
echo "- project: $PROJECT"
echo "- api: $API_URL"
echo "- web: $WEB_URL"
echo "- webhook: $WEBHOOK_URL"

docker compose -p "$PROJECT" -f "$COMPOSE_FILE" config --quiet
pass_step "compose config"

if [[ "$DRY_RUN" == "1" ]]; then
  echo "dry-run: compose config passed; runtime smoke not started."
  exit 0
fi

docker compose -p "$PROJECT" -f "$COMPOSE_FILE" up --build -d
pass_step "compose up"

wait_for "$API_URL/health" "API /health"
READY_JSON="$(request GET "$API_URL/ready")"
printf "%s" "$READY_JSON" | json_value "dependencies.runtimeDbRole" | grep -q "non_owner" 
pass_step "API /ready uses non-owner runtime DB role"
wait_for "$WEB_URL" "web root"
wait_for "$WEBHOOK_URL/health" "webhook /health"

docker compose -p "$PROJECT" -f "$COMPOSE_FILE" logs --tail=200 worker 2> >(redacted >&2) | grep -q '"status":"started"'
pass_step "worker started"

docker compose -p "$PROJECT" -f "$COMPOSE_FILE" ps postgres | grep -q "healthy"
pass_step "Postgres healthy"
docker compose -p "$PROJECT" -f "$COMPOSE_FILE" ps redis | grep -q "healthy"
pass_step "Redis healthy"
docker inspect "$(docker compose -p "$PROJECT" -f "$COMPOSE_FILE" ps -q migrate)" --format '{{.State.ExitCode}}' | grep -q '^0$'
pass_step "migrations completed"
docker inspect "$(docker compose -p "$PROJECT" -f "$COMPOSE_FILE" ps -q seed-smoke)" --format '{{.State.ExitCode}}' | grep -q '^0$'
pass_step "smoke seed completed"

METRICS_STATUS="$(curl -sS -o /tmp/devdoctor-metrics-denied.txt -w "%{http_code}" "$API_URL/metrics" 2> >(redacted >&2))"
test "$METRICS_STATUS" = "404"
pass_step "metrics denied without bearer token"
curl -fsS -H "authorization: Bearer $METRICS_TOKEN" "$API_URL/metrics" 2> >(redacted >&2) | grep -q "devdoctor_api_requests_total"
pass_step "metrics allowed with bearer token"

request GET "$API_URL/openapi.json" >/dev/null
pass_step "OpenAPI endpoint"
request GET "$API_URL/v1/auth/whoami" "$PROJECT_TOKEN" >/dev/null
pass_step "project token auth"

PAYLOAD="$(RUN_ID="$RUN_ID" smoke_payload)"
UPLOAD_JSON="$(request POST "$API_URL/v1/orgs/$ORG_ID/projects/$PROJECT_ID/check-runs" "$PROJECT_TOKEN" "$PAYLOAD")"
printf "%s" "$UPLOAD_JSON" | grep -q "$RUN_ID"
pass_step "sanitized check-run upload"

request GET "$API_URL/v1/orgs/$ORG_ID/projects/$PROJECT_ID/health" "$PROJECT_TOKEN" >/dev/null
request GET "$API_URL/v1/orgs/$ORG_ID/projects/$PROJECT_ID/top-failures" "$PROJECT_TOKEN" >/dev/null
request GET "$API_URL/v1/orgs/$ORG_ID/projects/$PROJECT_ID/stack" "$PROJECT_TOKEN" >/dev/null
request GET "$API_URL/v1/orgs/$ORG_ID/projects/$PROJECT_ID/check-runs/$RUN_ID" "$PROJECT_TOKEN" >/dev/null
pass_step "dashboard project endpoints"

request GET "$API_URL/v1/orgs/$ORG_ID/dashboard" "$ADMIN_TOKEN" >/dev/null
request GET "$API_URL/v1/orgs/$ORG_ID/slack/digest/preview" "$ADMIN_TOKEN" >/dev/null
pass_step "org dashboard and Slack preview"

AUDIT_JSON="$(request GET "$API_URL/v1/orgs/$ORG_ID/audit-logs" "$ADMIN_TOKEN")"
printf "%s" "$AUDIT_JSON" | grep -q "check_run.uploaded"
if printf "%s" "$AUDIT_JSON" | grep -Eq "$SECRET_CANARY|ddp_|ddc_"; then
  echo "Sensitive value appeared in audit response." >&2
  exit 1
fi
pass_step "upload audit log"

cleanup
trap - ERR
echo "Docker stack smoke passed."
echo "Summary: ${#PASSED_STEPS[@]} checks passed; stack shut down cleanly."
echo "- API: $API_URL"
echo "- Web: $WEB_URL"
echo "- Webhook: $WEBHOOK_URL"
