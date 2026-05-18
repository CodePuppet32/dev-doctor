# Dashboard

The dashboard is an aggregate setup-health surface for teams. It is intentionally project-focused and does not show named developer monitoring by default.

## Pages

- `/` lists organizations or explains how to seed/upload data.
- `/orgs/[orgId]` shows total projects, average setup health, projects with failures, and top failures.
- `/orgs/[orgId]/projects` lists projects with stack badges, health, and top failure.
- `/orgs/[orgId]/projects/[projectId]` shows health, stack tags, recent runs, top failures, recommendations, and CLI upload instructions.
- `/orgs/[orgId]/projects/[projectId]/runs` lists sanitized runs with URL-backed API filters.
- `/orgs/[orgId]/projects/[projectId]/runs/[runId]` shows grouped check results and safe evidence summary.
- `/orgs/[orgId]/projects/[projectId]/settings` manages beta project tokens and shows newly created tokens once.
- `/orgs/[orgId]/settings` documents upload and telemetry defaults.

## Metrics

Project health is a 0-100 read-through score from recent runs. Critical and error failures weigh more than warnings. No data is shown as "Not enough data" instead of healthy.

Top failures are ranked by failed/error check ID, provider, category, and severity.

Time to green is defined for beta but shown as "Not enough data" until there is enough privacy-safe run history.

## Privacy posture

The dashboard uses aggregate project health. It does not render developer names, machine names, usernames, raw output, env values, DSNs, or tokens.

Filters are backed by API query params. See `docs/dashboard-filters.md`.
