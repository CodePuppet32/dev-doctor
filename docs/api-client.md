# API Client

`packages/api-client` is a small beta client for supported API endpoints only.
It does not expose deferred surfaces such as billing, remote execution,
automatic fix PRs, Kubernetes, or marketplace features.

| Method                                      | Endpoint                                                        |
| ------------------------------------------- | --------------------------------------------------------------- |
| `health()`                                  | `GET /health`                                                   |
| `me()`                                      | `GET /v1/auth/whoami`                                           |
| `listProjects(orgId)`                       | `GET /v1/orgs/{orgId}/projects`                                 |
| `uploadCheckRun(orgId, projectId, payload)` | `POST /v1/orgs/{orgId}/projects/{projectId}/check-runs`         |
| `listCheckRuns(orgId, projectId)`           | `GET /v1/orgs/{orgId}/projects/{projectId}/check-runs`          |
| `getCheckRun(orgId, projectId, runId)`      | `GET /v1/orgs/{orgId}/projects/{projectId}/check-runs/{runId}`  |
| `projectHealth(orgId, projectId)`           | `GET /v1/orgs/{orgId}/projects/{projectId}/health`              |
| `topFailures(orgId, projectId)`             | `GET /v1/orgs/{orgId}/projects/{projectId}/top-failures`        |
| `stack(orgId, projectId)`                   | `GET /v1/orgs/{orgId}/projects/{projectId}/stack`               |
| `listProjectTokens(orgId, projectId)`       | `GET /v1/orgs/{orgId}/projects/{projectId}/tokens`              |
| `createProjectToken(...)`                   | `POST /v1/orgs/{orgId}/projects/{projectId}/tokens`             |
| `revokeProjectToken(...)`                   | `DELETE /v1/orgs/{orgId}/projects/{projectId}/tokens/{tokenId}` |
| `previewSlackDigest(orgId)`                 | `GET /v1/orgs/{orgId}/slack/digest/preview`                     |
| `sendSlackDigest(orgId)`                    | `POST /v1/orgs/{orgId}/slack/digest/send`                       |
| `listAuditLogs(orgId)`                      | `GET /v1/orgs/{orgId}/audit-logs`                               |

Tests assert the client does not call undocumented endpoints and that the
OpenAPI contract remains valid JSON.
