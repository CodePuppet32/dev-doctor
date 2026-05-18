# Dashboard Filters

Project check-run filters are URL-backed and API-backed, so filtered views are shareable.

## Check Runs

Supported query params:

- `provider_id`
- `status`
- `severity`
- `run_type`
- `profile`
- `branch`
- `from`
- `to`
- `limit`
- `sort`

Example:

```text
/orgs/<orgId>/projects/<projectId>/runs?provider_id=python_runtime&severity=error&profile=api
```

The web page sends the same params to:

```text
/v1/orgs/:orgId/projects/:projectId/check-runs
```

## Metrics

`project health` and `top failures` accept the same beta filter subset for `provider_id`, `severity`, `profile`, and date range. Empty filtered states explicitly say no runs match the selected filters.
