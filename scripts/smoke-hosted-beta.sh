#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DRY_RUN="${DEVDOCTOR_SMOKE_DRY_RUN:-0}"
API_URL="${DEVDOCTOR_API_URL:-}"
WEB_URL="${DEVDOCTOR_WEB_URL:-}"
ORG_ID="${DEVDOCTOR_ORG_ID:-}"
NODE_PROJECT_ID="${DEVDOCTOR_NODE_PROJECT_ID:-${DEVDOCTOR_PROJECT_ID:-}}"
PYTHON_PROJECT_ID="${DEVDOCTOR_PYTHON_PROJECT_ID:-$NODE_PROJECT_ID}"
NODE_PROJECT_TOKEN="${DEVDOCTOR_NODE_PROJECT_TOKEN:-${DEVDOCTOR_PROJECT_TOKEN:-}}"
PYTHON_PROJECT_TOKEN="${DEVDOCTOR_PYTHON_PROJECT_TOKEN:-$NODE_PROJECT_TOKEN}"
ADMIN_TOKEN="${DEVDOCTOR_ADMIN_TOKEN:-}"
SKIP_SLACK_SEND="${DEVDOCTOR_SMOKE_SKIP_SLACK_SEND:-1}"
SEND_SLACK="${DEVDOCTOR_SMOKE_SEND_SLACK:-0}"
SLACK_TEST_WEBHOOK="${DEVDOCTOR_SMOKE_SLACK_TEST_WEBHOOK_URL:-${DEVDOCTOR_SLACK_WEBHOOK_URL:-}}"
DASHBOARD_AUTH_PATH="${DEVDOCTOR_SMOKE_DASHBOARD_AUTH_PATH:-/login}"
RUN_ID_SUFFIX="$(date -u +%Y%m%d%H%M%S)"
SECRET_CANARY="devdoctor-hosted-smoke-secret-canary"
PASSED_STEPS=()

need() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "Missing required command: $1" >&2
    exit 2
  }
}

required_env() {
  local name="$1"
  local value="${!name:-}"
  if [[ -z "$value" ]]; then
    echo "$name is required." >&2
    exit 2
  fi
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

send_smoke_alert() {
  if [[ "${DEVDOCTOR_ALERTS_ENABLED:-false}" != "true" || -z "${DEVDOCTOR_ALERT_WEBHOOK_URL:-}" ]]; then
    return 0
  fi
  node -e "
const payload = {
  service: 'devdoctor',
  event: 'hosted_beta_smoke_failure',
  severity: 'critical',
  source: 'scripts.smoke-hosted-beta',
  message: 'Hosted beta smoke failed.',
  metadata: { dryRun: process.env.DEVDOCTOR_SMOKE_DRY_RUN === '1' },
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
  echo "Hosted beta smoke failed at line $line." >&2
  echo "Passed steps: ${PASSED_STEPS[*]:-(none)}" >&2
  send_smoke_alert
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
  if [[ "$DRY_RUN" == "1" ]]; then
    echo "dry-run: $method $url" | redacted
    return 0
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

first_run_id() {
  node -e "
let data = '';
process.stdin.on('data', (chunk) => (data += chunk));
process.stdin.on('end', () => {
  const parsed = JSON.parse(data);
  const run = parsed.checkRuns && parsed.checkRuns[0];
  const id = run && (run.runId || run.run_id || run.id);
  if (!id) process.exit(1);
  console.log(id);
});
"
}

run_cli_local() {
  local fixture="$1"
  local stack="$2"
  local token="$3"
  local project_id="$4"
  if [[ "$DRY_RUN" == "1" ]]; then
    echo "dry-run: local-only CLI $stack check using $fixture"
    echo "dry-run: upload $stack check result for project ${project_id:-<dry-run>}"
    pass_step "dry-run CLI $stack flow"
    return 0
  fi
  local cli="${DEVDOCTOR_CLI:-$ROOT/dist/devdoctor}"
  if [[ ! -x "$cli" && -x "$ROOT/dist/devdoctor.exe" ]]; then
    cli="$ROOT/dist/devdoctor.exe"
  fi
  if [[ ! -x "$cli" ]]; then
    echo "CLI binary not found. Build with pnpm cli:build or set DEVDOCTOR_CLI." >&2
    exit 2
  fi
  local workdir
  workdir="$(mktemp -d)"
  cp -R "$ROOT/$fixture/." "$workdir/"
  (
    cd "$workdir"
    "$cli" init --stack "$stack" --overwrite >/dev/null
    "$cli" check --json --no-upload >/dev/null || test "$?" -eq 1
    pass_step "local-only CLI $stack check"
    if [[ "$DRY_RUN" == "1" ]]; then
      echo "dry-run: upload $stack check result for project $project_id"
    else
      SMOKE_SECRET_CANARY="$SECRET_CANARY" \
        DEVDOCTOR_API_URL="$API_URL" \
        DEVDOCTOR_ORG_ID="$ORG_ID" \
        DEVDOCTOR_PROJECT_ID="$project_id" \
        DEVDOCTOR_PROJECT_TOKEN="$token" \
        "$cli" check --json --upload >/dev/null || test "$?" -eq 1
    fi
  )
  rm -rf "$workdir"
  pass_step "sanitized $stack upload"
}

need curl
need node
required_env API_URL
required_env WEB_URL

if [[ "$DRY_RUN" != "1" ]]; then
  required_env ORG_ID
  required_env NODE_PROJECT_ID
  required_env PYTHON_PROJECT_ID
  required_env NODE_PROJECT_TOKEN
  required_env PYTHON_PROJECT_TOKEN
fi

if [[ "$SKIP_SLACK_SEND" == "1" || "$SKIP_SLACK_SEND" == "true" ]]; then
  SEND_SLACK="0"
fi
if [[ "$SEND_SLACK" == "1" ]]; then
  required_env ADMIN_TOKEN
  if [[ -z "$SLACK_TEST_WEBHOOK" ]]; then
    echo "Slack send requires DEVDOCTOR_SMOKE_SLACK_TEST_WEBHOOK_URL or DEVDOCTOR_SLACK_WEBHOOK_URL." >&2
    exit 2
  fi
fi

trap 'on_error "$LINENO"' ERR

echo "DevDoctor hosted beta smoke"
echo "- api: $API_URL"
echo "- web: $WEB_URL"
echo "- dry-run: $DRY_RUN"
echo "- org/project: ${ORG_ID:-<dry-run>} / ${NODE_PROJECT_ID:-<dry-run>}"

request GET "$API_URL/health" >/dev/null
pass_step "API /health"
request GET "$API_URL/ready" >/dev/null
pass_step "API /ready"
request GET "$API_URL/openapi.json" >/dev/null
pass_step "OpenAPI endpoint"
request GET "$API_URL/v1/auth/whoami" "$NODE_PROJECT_TOKEN" >/dev/null
pass_step "project token auth"

if [[ "$DRY_RUN" == "1" ]]; then
  echo "dry-run: GET $WEB_URL"
  echo "dry-run: GET $WEB_URL$DASHBOARD_AUTH_PATH"
else
  curl -fsS "$WEB_URL" >/dev/null 2> >(redacted >&2) || {
    echo "Web root did not respond at $WEB_URL" >&2
    exit 1
  }
  curl -fsS "$WEB_URL$DASHBOARD_AUTH_PATH" >/dev/null 2> >(redacted >&2) || {
    echo "Dashboard/auth path did not respond at $WEB_URL$DASHBOARD_AUTH_PATH" >&2
    exit 1
  }
fi
pass_step "web root and dashboard/auth path"

NODE_RUN_ID="hosted-node-$RUN_ID_SUFFIX"
PYTHON_RUN_ID="hosted-python-$RUN_ID_SUFFIX"
run_cli_local "examples/node-docker-compose" "node" "$NODE_PROJECT_TOKEN" "$NODE_PROJECT_ID"
run_cli_local "examples/python-fastapi-uv" "python" "$PYTHON_PROJECT_TOKEN" "$PYTHON_PROJECT_ID"

request GET "$API_URL/v1/orgs/$ORG_ID/projects/$NODE_PROJECT_ID/health" "$NODE_PROJECT_TOKEN" >/dev/null
request GET "$API_URL/v1/orgs/$ORG_ID/projects/$NODE_PROJECT_ID/top-failures" "$NODE_PROJECT_TOKEN" >/dev/null
request GET "$API_URL/v1/orgs/$ORG_ID/projects/$NODE_PROJECT_ID/stack" "$NODE_PROJECT_TOKEN" >/dev/null
request GET "$API_URL/v1/orgs/$ORG_ID/projects/$PYTHON_PROJECT_ID/health" "$PYTHON_PROJECT_TOKEN" >/dev/null
request GET "$API_URL/v1/orgs/$ORG_ID/projects/$PYTHON_PROJECT_ID/top-failures" "$PYTHON_PROJECT_TOKEN" >/dev/null
request GET "$API_URL/v1/orgs/$ORG_ID/projects/$PYTHON_PROJECT_ID/stack" "$PYTHON_PROJECT_TOKEN" >/dev/null
pass_step "project health/top-failures/stack endpoints"

if [[ "$DRY_RUN" == "1" ]]; then
  trap - ERR
  echo "Hosted beta smoke dry-run passed."
  echo "Summary: ${#PASSED_STEPS[@]} checks planned."
  exit 0
fi

NODE_RUN_JSON="$(request GET "$API_URL/v1/orgs/$ORG_ID/projects/$NODE_PROJECT_ID/check-runs" "$NODE_PROJECT_TOKEN")"
if printf '%s' "$NODE_RUN_JSON" | grep -q "$SECRET_CANARY"; then
  echo "Secret canary appeared in API check-run response." >&2
  exit 1
fi
NODE_DETAIL_ID="$(printf '%s' "$NODE_RUN_JSON" | first_run_id)" || {
  echo "Could not find a Node check-run id in the hosted smoke response." >&2
  exit 1
}
request GET "$API_URL/v1/orgs/$ORG_ID/projects/$NODE_PROJECT_ID/check-runs/$NODE_DETAIL_ID" "$NODE_PROJECT_TOKEN" >/dev/null
pass_step "check-run detail and secret canary absence"

if [[ -n "$ADMIN_TOKEN" ]]; then
  request GET "$API_URL/v1/orgs/$ORG_ID/slack/digest/preview" "$ADMIN_TOKEN" >/dev/null
  pass_step "Slack digest preview"
  if [[ "$SEND_SLACK" == "1" ]]; then
    request POST "$API_URL/v1/orgs/$ORG_ID/slack/digest/send" "$ADMIN_TOKEN" "" >/dev/null
    pass_step "Slack digest test send"
  fi

  AUDIT_JSON="$(request GET "$API_URL/v1/orgs/$ORG_ID/audit-logs" "$ADMIN_TOKEN")"
  if printf '%s' "$AUDIT_JSON" | grep -Eq "$SECRET_CANARY|ddp_|ddc_"; then
    echo "Sensitive value appeared in audit response." >&2
    exit 1
  fi
  pass_step "audit logs and sensitive value absence"
else
  echo "Skipping admin-only Slack preview and audit checks because DEVDOCTOR_ADMIN_TOKEN is not set."
fi

trap - ERR
echo "Hosted beta smoke passed."
echo "Summary: ${#PASSED_STEPS[@]} checks passed."
