# Beta API Contract

The API exposes a maintained beta contract at:

```text
GET /openapi.json
```

The contract is intentionally scoped to supported beta workflows:

- health and readiness
- device auth and beta invite login
- session logout and `whoami`
- organization/project reads and controlled setup writes
- project token create/list/revoke
- check-run upload/list/detail
- dashboard, health, top failures, stack tags, and filters
- audit logs for admins
- config validation
- aggregate-only Slack digest preview/send
- API client coverage for these supported beta endpoints

Deferred or unsupported surfaces are not documented as production endpoints:
billing, Kubernetes, marketplace, remote execution, automatic fix PRs,
SaaS-triggered GitHub execution, Slack interactive commands, and enterprise SSO.

## Auth

Most endpoints use bearer auth with either a CLI/browser session token or a
scoped project token. Project tokens remain bound to one org/project and can
only exercise their scopes.

## Error Shape

Errors use:

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "You do not have access to this resource.",
    "requestId": "..."
  }
}
```

Rate limits use `RATE_LIMITED` and include `retry-after` when practical.

## Maintenance Rule

When adding a beta-supported endpoint, update `apps/api/src/lib/openapi.ts` and
the API contract/API-client tests. Do not add aspirational paths for deferred
product ideas. See `docs/api-client.md`.
