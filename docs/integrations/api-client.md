# API Client

Last reviewed: 2026-05-24  
Status: beta TypeScript client

`@devdoctor/api-client` is a small typed wrapper around supported beta API
endpoints. It returns raw `Response` objects so callers can decide how to parse
and handle errors.

## Who This Page Is For

Developers writing internal beta tooling around DevDoctor APIs.

## Prerequisites

- API base URL.
- CLI/browser session token or scoped project token.

## Usage

```ts
import { DevDoctorApiClient } from "@devdoctor/api-client";

const client = new DevDoctorApiClient({
  baseUrl: "https://api.devdoctor.example",
  token: "ddp_example_project_token_do_not_use",
});

const response = await client.projectHealth("org-id", "project-id");
if (!response.ok) throw new Error(await response.text());
const data = await response.json();
```

## Supported Methods

| Method                                          | Endpoint                                                        |
| ----------------------------------------------- | --------------------------------------------------------------- |
| `health()`                                      | `GET /health`                                                   |
| `me()`                                          | `GET /v1/auth/whoami`                                           |
| `listProjects(orgId)`                           | `GET /v1/orgs/{orgId}/projects`                                 |
| `uploadCheckRun(orgId, projectId, payload)`     | `POST /v1/orgs/{orgId}/projects/{projectId}/check-runs`         |
| `listCheckRuns(orgId, projectId)`               | `GET /v1/orgs/{orgId}/projects/{projectId}/check-runs`          |
| `getCheckRun(orgId, projectId, runId)`          | `GET /v1/orgs/{orgId}/projects/{projectId}/check-runs/{runId}`  |
| `projectHealth(orgId, projectId)`               | `GET /v1/orgs/{orgId}/projects/{projectId}/health`              |
| `topFailures(orgId, projectId)`                 | `GET /v1/orgs/{orgId}/projects/{projectId}/top-failures`        |
| `stack(orgId, projectId)`                       | `GET /v1/orgs/{orgId}/projects/{projectId}/stack`               |
| `listProjectTokens(orgId, projectId)`           | `GET /v1/orgs/{orgId}/projects/{projectId}/tokens`              |
| `createProjectToken(orgId, projectId, body)`    | `POST /v1/orgs/{orgId}/projects/{projectId}/tokens`             |
| `revokeProjectToken(orgId, projectId, tokenId)` | `DELETE /v1/orgs/{orgId}/projects/{projectId}/tokens/{tokenId}` |
| `previewSlackDigest(orgId)`                     | `GET /v1/orgs/{orgId}/slack/digest/preview`                     |
| `sendSlackDigest(orgId)`                        | `POST /v1/orgs/{orgId}/slack/digest/send`                       |
| `listAuditLogs(orgId)`                          | `GET /v1/orgs/{orgId}/audit-logs`                               |

## Privacy

Do not log bearer tokens or response bodies that may contain newly created
project token material. Token create responses show the full token once.

## Related Pages

- [API Overview](../api/overview.md)
- Existing API client doc: [API Client](../api-client.md)
