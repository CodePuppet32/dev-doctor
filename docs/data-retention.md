# Data Retention

Retention is dry-run-first and audited. It covers check-run data only by
default.

## Commands

Dry run:

```bash
DATABASE_URL=postgresql://... pnpm retention:dry-run
```

Execute:

```bash
DATABASE_URL=postgresql://... pnpm retention:execute
```

The execute script is equivalent to:

```bash
node scripts/retention-dry-run.mjs --execute --confirm=delete-old-check-runs
```

## Settings

| Setting                                             | Purpose                                                    |
| --------------------------------------------------- | ---------------------------------------------------------- |
| `DEVDOCTOR_RETENTION_DAYS`                          | Age cutoff in days. Defaults to `90`.                      |
| `DEVDOCTOR_RETENTION_ORG_ID`                        | Optional org-scoped cleanup.                               |
| `DEVDOCTOR_RETENTION_AUDIT_ORG_ID`                  | Org to audit when a global dry run finds no affected rows. |
| `DEVDOCTOR_RETENTION_MODE=execute`                  | Alternate execute switch for automation.                   |
| `DEVDOCTOR_RETENTION_CONFIRM=delete-old-check-runs` | Required confirmation for execute mode.                    |

## Data Deleted

- `check_results` older than the cutoff
- `check_runs` older than the cutoff

Audit logs are retained by default. Do not delete audit logs through this script;
they need a separate longer-retention policy.

## Audit Events

For affected orgs, the script writes:

- `retention.dry-run.started`
- `retention.dry-run.completed`
- `retention.execute.started`
- `retention.execute.completed`

Metadata includes days, cutoff, row counts, and `auditLogsRetained: true`. It
does not include evidence values, raw output, env values, tokens, or DSNs.
