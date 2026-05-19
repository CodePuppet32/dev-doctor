# Admin Beta Guide

## Create Demo Data

```bash
pnpm db:test:up
pnpm db:test:migrate
TOKEN_HASH_SECRET=devdoctor-local-smoke-token-hash-secret DATABASE_URL=postgresql://devdoctor:devdoctor@localhost:55432/devdoctor pnpm db:seed
```

The seed prints demo org, project IDs, and a local demo project token.

## Invite Users

Set:

```bash
DEVDOCTOR_BETA_INVITE_CODE=change-me
DEVDOCTOR_BETA_INVITE_ORG_ID=<org-id>
DEVDOCTOR_BETA_INVITE_ROLE=developer
```

Users log in through `/login`. The configured org is authoritative, and failed login attempts are audited without storing the invite code. Production OIDC is deferred.

## Create Project Tokens

Use the dashboard project settings page or:

```bash
curl -X POST "$DEVDOCTOR_API_URL/v1/orgs/$ORG_ID/projects/$PROJECT_ID/tokens" \
  -H "authorization: Bearer $USER_TOKEN" \
  -H "content-type: application/json" \
  -d '{"name":"ci upload","scopes":["check_run:write","project:read","project:health:read"],"expiresAt":null}'
```

## Dashboard

Review project health, filters, top failures, stack tags, token metadata, and audit logs.

## Audit Logs

Admins can call:

```bash
curl -H "authorization: Bearer $USER_TOKEN" "$DEVDOCTOR_API_URL/v1/orgs/$ORG_ID/audit-logs"
```

Audit logs include actor type, scoped target, request ID, action, and token prefix metadata only.

## Operational Checks

- API `/health` and `/ready`
- Webhook `/health`
- Worker startup logs
- Postgres migration status
- Redis availability for worker queues

## Current Beta Limits

- Browser auth is invite-code beta auth, not production OIDC.
- Refresh tokens remain deferred.
- Distributed Redis rate limiting remains a future hardening step.
- Token rotation is revoke-and-create for this phase.
