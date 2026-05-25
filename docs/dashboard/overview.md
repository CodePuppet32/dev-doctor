# Dashboard Overview

Last reviewed: 2026-05-24  
Status: controlled beta dashboard

The dashboard is a project-focused setup-health surface for teams. It shows
aggregate setup health and sanitized check-run history. It is not an individual
developer surveillance product.

## Who This Page Is For

Team admins, developers using optional upload, platform teams, and support
engineers triaging setup issues.

## Prerequisites

- Hosted or local API/web services running.
- Browser beta auth or development auth configured.
- At least one project and optional uploaded check run.

## Pages

| Route                                             | What It Shows                                                                                | Access                                 |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------- | -------------------------------------- |
| `/orgs/[orgId]`                                   | Total projects, average setup health, projects with failures, top failures.                  | Org dashboard readers.                 |
| `/orgs/[orgId]/projects`                          | Project list with health and top failure summary.                                            | Org dashboard readers.                 |
| `/orgs/[orgId]/projects/[projectId]`              | Project health, stack tags, recent runs, top failures, recommendations, upload instructions. | Project readers.                       |
| `/orgs/[orgId]/projects/[projectId]/runs`         | Sanitized run list with URL-backed filters.                                                  | Project readers.                       |
| `/orgs/[orgId]/projects/[projectId]/runs/[runId]` | Grouped check results and safe evidence summary.                                             | Project readers.                       |
| `/orgs/[orgId]/projects/[projectId]/settings`     | Project token management.                                                                    | Maintainer/admin/owner token managers. |
| `/orgs/[orgId]/settings`                          | Audit logs and upload/security notes.                                                        | Admin/owner for audit logs.            |

## Project Health

Project health is a 0-100 score derived from recent runs. Critical and error
failures weigh more than warnings. No data is shown as not enough data.

## Check Runs

Check-run pages use sanitized API data:

- run ID;
- source (`cli` or `ci`);
- run type (`check`, `setup`, `ci_validate`);
- provider/check/status/severity;
- allowed evidence;
- fix availability and risk.

## Filters

Supported API and dashboard filters:

- `provider_id`
- `status`
- `severity`
- `run_type`
- `profile`
- `branch`
- `category`
- `from`
- `to`
- `limit`
- `sort`

Use filters when a project has many runs or when investigating one provider.

## Top Failures And Recommendations

Top failures aggregate recurring failed/error check IDs and attach
recommendations. They are intended to help platform teams prioritize setup
friction across projects.

## Stack Badges

Stack badges summarize safe provider/check signals such as Node, Python, Docker,
Postgres, Redis, env files, and Git. They link into filtered runs when a project
context is available.

## Project Tokens

Project token management shows:

- token name;
- prefix;
- last four characters;
- scopes;
- expiry;
- revocation time;
- last-used time.

The full token is shown once at creation and is never returned by list
endpoints. Browser token operations go through same-origin Next API routes so
the HTTP-only dashboard session is attached server-side.

## Audit Logs

Audit logs include security-relevant beta events such as token creation,
revocation, auth failures, uploads, forbidden access, retention runs, and Slack
digest sends. Access is admin/owner gated.

## Slack Digest

Slack digest preview/send is aggregate-only. Send is admin/owner gated,
rate-limited, audited, and disabled unless explicitly configured.

## Privacy Notices

Dashboard pages should state that env values, DSNs, tokens, raw output, machine
IDs, and individual rankings are not shown. Run detail pages should show only
allowed evidence.

## Troubleshooting Empty States

| Empty State          | Likely Cause                                               | Fix                                                      |
| -------------------- | ---------------------------------------------------------- | -------------------------------------------------------- |
| No organizations     | Browser session has no membership or seed data is missing. | Login with the right invite org or seed local beta data. |
| No projects          | Project has not been created or user lacks access.         | Create a project or verify membership.                   |
| No runs              | No upload has completed for this project.                  | Run `devdoctor check --upload`.                          |
| Filters show nothing | Query filters exclude available runs.                      | Clear filters or inspect raw run list.                   |
| Token UI denied      | Role lacks token management permission.                    | Ask an admin/maintainer/owner.                           |
| Audit denied         | Role is below admin.                                       | Ask an admin/owner to review logs.                       |

## Related Pages

- [Team Upload Quickstart](../getting-started/quickstart-team-upload.md)
- [Privacy And Security](../security/privacy.md)
- Existing dashboard doc: [Dashboard](../dashboard.md)
- Existing filter doc: [Dashboard Filters](../dashboard-filters.md)
