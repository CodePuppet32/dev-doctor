# Rollback Runbook

Use this when a controlled beta release causes failed startup, broken upload,
dashboard auth/token regressions, or migration problems.

## Bad Release Detection

Rollback is justified when any of these fail after deploy:

- API `/ready`
- dashboard `/login`
- beta login
- project token create/list/revoke through Next proxy routes
- CLI upload with a scoped project token
- revoked-token rejection
- audit log query

## CLI Rollback

Keep previous release archives and `checksums.txt`. Reinstall the previous
verified archive with `scripts/install-devdoctor.sh` or
`scripts/install-devdoctor.ps1`, then run:

```bash
devdoctor --version
devdoctor doctor
devdoctor check --json --no-upload
```

## Service Rollback

API, web, worker, and webhook should be rolled back independently to the last
known good image. Keep `TOKEN_HASH_SECRET` unchanged unless responding to a
secret compromise. After rollback, run `/health`, `/ready`, dashboard login, and
the upload/token/audit smoke path.

## Database Rollback

Prefer forward-fix migrations. Restore from backup only when the schema or data
is unsafe and the previous service image cannot operate. Follow
`docs/migration-runbook.md` for restore steps.

## Token Secret Emergency Rotation

Rotate `TOKEN_HASH_SECRET` only for suspected compromise. Rotation invalidates
all CLI sessions, browser sessions, device codes, and project tokens.

1. Stop API writers if possible.
2. Set a new generated `TOKEN_HASH_SECRET`.
3. Restart API and web.
4. Recreate project tokens for pilot projects.
5. Ask users to log in again.
6. Confirm old project tokens fail and audit logs do not contain full token values.

## Webhook Rollback

If webhook signature behavior breaks, disable GitHub webhook routing with
`WEBHOOK_GITHUB_ENABLED=false` or redeploy the previous webhook image. Stripe
webhooks remain disabled until verified signature handling exists.

## Post-Rollback Smoke

Run the beta smoke or the equivalent manual checks:

- API health/readiness
- beta login
- project token create/list/revoke
- CLI Node and Python upload
- revoked token fails
- audit logs show security events
- secret canary does not appear in stored check-run data
