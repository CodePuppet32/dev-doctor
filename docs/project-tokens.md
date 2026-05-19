# Project Tokens

Project tokens are scoped credentials for CLI, CI, and local beta automation. They are optional; local checks still work without them.

## Format And Storage

- Generated tokens use the `ddp_` prefix.
- Tokens are shown only once at creation.
- The API stores only an HMAC-SHA-256 hash, prefix, last four characters, scopes, expiry, revocation time, and last-used time.
- Full tokens are never returned by list endpoints and must not be written to `.devdoctor.yml`.

## Scopes

- `check_run:write`
- `project:read`
- `project:health:read`
- `config:validate`
- `token:metadata:read` is reserved for narrow metadata use.

Project tokens cannot manage other tokens, members, billing, or admin settings.

## API

```http
POST /v1/orgs/:orgId/projects/:projectId/tokens
GET /v1/orgs/:orgId/projects/:projectId/tokens
DELETE /v1/orgs/:orgId/projects/:projectId/tokens/:tokenId
```

Create response includes the full token once. List responses include only display metadata.

Dashboard browser operations use same-origin Next routes under `/api/orgs/...`
so the HTTP-only dashboard session cookie is read server-side and never exposed
to browser JavaScript. Mutating proxy routes reject missing or cross-origin
`Origin` headers.

## CLI Usage

```bash
export DEVDOCTOR_API_URL=http://localhost:4000
export DEVDOCTOR_ORG_ID=<org-id>
export DEVDOCTOR_PROJECT_ID=<project-id>
export DEVDOCTOR_PROJECT_TOKEN=ddp_...
devdoctor check --upload
```

`DEVDOCTOR_PROJECT_TOKEN` takes precedence over a logged-in CLI session. `--no-upload` always wins.

## Rotation

Create a replacement token, update local/CI secret storage, verify upload, then revoke the old token. Full rotate endpoint support is intentionally deferred until beta usage patterns are clearer.
