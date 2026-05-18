#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CLI_BIN="${DEVDOCTOR_CLI_BIN:-$ROOT_DIR/cli/devdoctor}"
EXAMPLE_DIR="${1:-$ROOT_DIR/examples/node-docker-compose}"

export DEVDOCTOR_API_URL="${DEVDOCTOR_API_URL:-http://localhost:4000}"
export DEVDOCTOR_ORG_ID="${DEVDOCTOR_ORG_ID:-00000000-0000-4000-8000-000000000001}"
export DEVDOCTOR_PROJECT_ID="${DEVDOCTOR_PROJECT_ID:-00000000-0000-4000-8000-000000000101}"
export DEVDOCTOR_PROJECT_TOKEN="${DEVDOCTOR_PROJECT_TOKEN:-ddp_local_demo_token_please_rotate_1234567890abcdef}"

cd "$EXAMPLE_DIR"
"$CLI_BIN" check --upload
