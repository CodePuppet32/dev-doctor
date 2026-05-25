# API Overview

Last reviewed: 2026-05-24  
Status: maintained beta API contract

The DevDoctor API supports beta auth, project tokens, sanitized check-run
ingestion, dashboard reads, config validation, audit logs, and aggregate Slack
digest preview/send.

## Who This Page Is For

Developers integrating with the beta API, operators validating OpenAPI, and
security reviewers inspecting supported endpoints.

## Prerequisites

- API base URL.
- Bearer token for authenticated endpoints.
- Project token with appropriate scopes for upload/read calls.

## OpenAPI

```http
GET /openapi.json
```

Use OpenAPI as the endpoint source of truth. Do not expose deferred endpoints as
stable.

## Authentication

Most endpoints use:

```http
Authorization: Bearer <token>
```

Token types:

- CLI/browser session token (`ddc_`), resolved to user memberships.
- Project token (`ddp_`), scoped to one org/project and explicit scopes.

## Supported Endpoints

| Endpoint                                                   | Method   | Purpose                                                |
| ---------------------------------------------------------- | -------- | ------------------------------------------------------ |
| `/health`                                                  | GET      | Liveness.                                              |
| `/ready`                                                   | GET      | Dependency readiness.                                  |
| `/openapi.json`                                            | GET      | Beta OpenAPI contract.                                 |
| `/metrics`                                                 | GET      | Safe aggregate metrics with hosted token.              |
| `/v1/auth/device/start`                                    | POST     | Start CLI device auth.                                 |
| `/v1/auth/device/poll`                                     | POST     | Poll CLI device auth.                                  |
| `/v1/auth/device/approve`                                  | POST     | Approve device code in authenticated/dev beta context. |
| `/v1/auth/beta/login`                                      | POST     | Controlled beta invite login.                          |
| `/v1/auth/logout`                                          | POST     | Revoke current session.                                |
| `/v1/auth/whoami`                                          | GET      | Current actor.                                         |
| `/v1/orgs`                                                 | GET/POST | List orgs; create org in development/admin setup mode. |
| `/v1/orgs/{orgId}`                                         | GET      | Org metadata.                                          |
| `/v1/orgs/{orgId}/members`                                 | GET      | Admin member list.                                     |
| `/v1/orgs/{orgId}/audit-logs`                              | GET      | Admin audit logs.                                      |
| `/v1/orgs/{orgId}/dashboard`                               | GET      | Aggregate org dashboard.                               |
| `/v1/orgs/{orgId}/projects`                                | GET/POST | List/create projects.                                  |
| `/v1/orgs/{orgId}/projects/{projectId}`                    | GET      | Project metadata.                                      |
| `/v1/orgs/{orgId}/projects/{projectId}/check-runs`         | GET/POST | List/upload sanitized check runs.                      |
| `/v1/orgs/{orgId}/projects/{projectId}/check-runs/{runId}` | GET      | Check-run detail.                                      |
| `/v1/orgs/{orgId}/projects/{projectId}/health`             | GET      | Project health.                                        |
| `/v1/orgs/{orgId}/projects/{projectId}/top-failures`       | GET      | Top recurring failures.                                |
| `/v1/orgs/{orgId}/projects/{projectId}/stack`              | GET      | Stack tags.                                            |
| `/v1/orgs/{orgId}/projects/{projectId}/tokens`             | GET/POST | List/create project tokens.                            |
| `/v1/orgs/{orgId}/projects/{projectId}/tokens/{tokenId}`   | DELETE   | Revoke project token.                                  |
| `/v1/orgs/{orgId}/projects/{projectId}/config/validate`    | POST     | Validate config.                                       |
| `/v1/orgs/{orgId}/slack/digest/preview`                    | GET      | Preview Slack digest.                                  |
| `/v1/orgs/{orgId}/slack/digest/send`                       | POST     | Send opt-in Slack digest.                              |

## Check-Run Upload

```bash
curl -sS -X POST \
  -H "authorization: Bearer ddp_example_project_token_do_not_use" \
  -H "content-type: application/json" \
  -H "idempotency-key: run-123" \
  --data @check-run.json \
  "https://api.devdoctor.example/v1/orgs/<org-id>/projects/<project-id>/check-runs"
```

The API accepts sanitized payloads with:

- run ID;
- source (`cli` or `ci`);
- run type;
- project slug;
- config version;
- provider/rule-pack metadata;
- summary counts;
- CLI version, OS, arch;
- branch/commit when available;
- check results and allowed evidence.

Forbidden evidence returns HTTP 400 with code `FORBIDDEN_SENSITIVITY`.

## Filters

List and health/top-failure endpoints accept:

- `provider_id`
- `status`
- `severity`
- `run_type`
- `profile`
- `branch`
- `category`
- `from`
- `to`
- `limit` up to `100`
- `sort`: `created_at_asc` or `created_at_desc`

## Project Tokens

Create:

```bash
curl -sS -X POST \
  -H "authorization: Bearer <admin-session-token>" \
  -H "content-type: application/json" \
  --data '{"name":"ci","scopes":["check_run:write","project:read","project:health:read"]}' \
  "https://api.devdoctor.example/v1/orgs/<org-id>/projects/<project-id>/tokens"
```

The full token appears only in the create response. Store it outside the repo.

## Slack Digest

Preview:

```bash
curl -sS \
  -H "authorization: Bearer <admin-or-reader-token>" \
  "https://api.devdoctor.example/v1/orgs/<org-id>/slack/digest/preview"
```

Send:

```bash
curl -sS -X POST \
  -H "authorization: Bearer <admin-or-owner-token>" \
  "https://api.devdoctor.example/v1/orgs/<org-id>/slack/digest/send"
```

## TypeScript Client

```ts
import { DevDoctorApiClient } from "@devdoctor/api-client";

const client = new DevDoctorApiClient({
  baseUrl: "https://api.devdoctor.example",
  token: "ddp_example_project_token_do_not_use",
});

const health = await client.projectHealth("org-id", "project-id");
```

## Error Shape

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "You do not have access to this resource.",
    "requestId": "request-id"
  }
}
```

Common errors:

| HTTP | Code                                                                           | Meaning                            |
| ---- | ------------------------------------------------------------------------------ | ---------------------------------- |
| 400  | `BAD_REQUEST` or `FORBIDDEN_SENSITIVITY`                                       | Invalid body or rejected evidence. |
| 401  | `UNAUTHORIZED`                                                                 | Missing/invalid token.             |
| 403  | `FORBIDDEN`                                                                    | Actor lacks access or scope.       |
| 404  | `PROJECT_NOT_FOUND`, `ORG_NOT_FOUND`, `CHECK_RUN_NOT_FOUND`, `TOKEN_NOT_FOUND` | Resource missing or inaccessible.  |
| 409  | `SLACK_DELIVERY_DISABLED`                                                      | Slack send disabled.               |
| 429  | `RATE_LIMITED`                                                                 | Rate limit exceeded.               |

## Related Pages

- Existing API contract doc: [Beta API Contract](../api.md)
- [API Client](../integrations/api-client.md)
- [Privacy And Security](../security/privacy.md)
