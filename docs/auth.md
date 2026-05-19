# Auth Model

Phase 5 adds a beta auth foundation without making SaaS required for local checks.

## Actors

- `development`: local beta actor enabled only with `DEVDOCTOR_AUTH_MODE=development`.
- `user`: logged-in dashboard or CLI user backed by org memberships.
- `project_token`: project-scoped token for CLI/CI check-run upload.
- `service`: reserved for internal worker/service calls.

`AuthContext` carries actor type, actor ID, optional org/project IDs, role, scopes, request ID, and auth method.

## Roles

- `owner`: manage orgs, members, project tokens, dashboards, and uploads.
- `admin`: manage projects and project tokens, read dashboards, upload runs.
- `maintainer`: manage project settings/tokens, read dashboards, upload runs.
- `developer`: upload runs and read project dashboards.
- `viewer`: read dashboards only.

All org/project APIs enforce membership or scoped token access on the API. Frontend filtering is not treated as authorization.

## CLI Device Login

`devdoctor login` starts `POST /v1/auth/device/start`, prints the verification URL and code, then polls `POST /v1/auth/device/poll`.

Local beta approval is available at `POST /v1/auth/device/approve` when the API is already authenticated or running explicit development auth. Future production replacement can use OAuth/OIDC while preserving the CLI command shape.

CLI tokens use the `ddc_` prefix, expire, and are stored only in the local auth store. The fallback file store is user-only (`0600` on POSIX) and documented as a beta fallback, not a long-term keychain replacement.

## Development Auth

Development auth is disabled by default. Enable it only for local beta:

```bash
DEVDOCTOR_AUTH_MODE=development
```

If `NODE_ENV=production`, the API refuses startup with development auth unless `DEVDOCTOR_ALLOW_DEVELOPMENT_AUTH_IN_PRODUCTION=1` is set.

## Browser Beta Login

The dashboard has invite-code beta login at `/login`. The API endpoint is `POST /v1/auth/beta/login` and requires:

- `DEVDOCTOR_BETA_INVITE_CODE`
- `DEVDOCTOR_BETA_INVITE_ORG_ID`
- `DEVDOCTOR_BETA_INVITE_ROLE`

The configured invite org is authoritative; the browser cannot choose another org. Use `developer` or `viewer` for controlled pilots. `maintainer`, `admin`, and `owner` are rejected unless `DEVDOCTOR_BETA_ALLOW_ELEVATED_INVITE_ROLE=1` is set intentionally.

Successful browser login creates a hashed `ddc_` session in the existing CLI session table and the web app stores the returned token in an HTTP-only `SameSite=Lax` cookie. The cookie is `Secure` when `NODE_ENV=production`. Dashboard token-management writes go through same-origin Next route handlers that attach the bearer token server-side and reject missing or cross-origin `Origin` headers. Failed beta login attempts are audited without storing invite-code values.

## Token Hash Secret

`TOKEN_HASH_SECRET` is required outside `NODE_ENV=test`, and production startup refuses the built-in local default. Changing this secret invalidates existing CLI sessions, browser sessions, device codes, and project tokens because only HMAC hashes are stored.

## Production TODOs

- Replace local beta approval with an OAuth/OIDC provider.
- Add refresh-token rotation if longer CLI sessions are needed.
- Add stronger distributed rate limits for auth endpoints.
