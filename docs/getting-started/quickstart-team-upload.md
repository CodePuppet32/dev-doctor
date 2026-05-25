# Team Upload Quickstart

Last reviewed: 2026-05-24  
Status: controlled beta

Upload is optional. Use it when a team wants sanitized check-run results to feed
project health, top failures, stack tags, and dashboard history.

## Who This Page Is For

Team admins and developers joining a controlled beta workspace.

## Prerequisites

- DevDoctor CLI installed.
- `.devdoctor.yml` committed or ready in the repo.
- A DevDoctor org/project already created in the dashboard or API.
- A scoped project token or a logged-in CLI session.

## Privacy Check First

Run locally before uploading:

```bash
devdoctor check --json --no-upload
```

Confirm the output does not contain secrets, env values, DSNs, tokens, raw
command output, developer names, or machine IDs.

## Use A Project Token

Store project tokens outside the repo. Do not put them in `.devdoctor.yml`.

```bash
export DEVDOCTOR_API_URL=https://api.devdoctor.example
export DEVDOCTOR_ORG_ID=<org-id>
export DEVDOCTOR_PROJECT_ID=<project-id>
export DEVDOCTOR_PROJECT_TOKEN=ddp_example_project_token_do_not_use
devdoctor check --upload
```

`DEVDOCTOR_PROJECT_TOKEN` takes precedence over a logged-in CLI session.

## Use CLI Login

```bash
devdoctor login --api-url https://api.devdoctor.example
devdoctor orgs list
devdoctor projects list --org <org-id>
devdoctor project link --org <org-id> --project <project-id>
devdoctor check --upload
```

The CLI stores a `ddc_` session in the local DevDoctor auth store. The current
file-backed store is a beta fallback, not a long-term OS keychain replacement.

## Upload Precedence

| Setting                          | Behavior                                                       |
| -------------------------------- | -------------------------------------------------------------- |
| `--no-upload`                    | Always disables upload for that run.                           |
| `--upload`                       | Attempts upload and returns exit code `4` if the upload fails. |
| `reporting.upload_results: true` | Enables upload when auth/project settings are available.       |
| Project token env var            | Enables upload when org/project settings are available.        |
| Logged-in linked session         | Enables upload when org/project link is saved.                 |

## Verify In The Dashboard

After upload:

1. Open `/orgs/<orgId>/projects/<projectId>`.
2. Confirm project health and stack tags update.
3. Open recent runs and inspect sanitized check results.
4. Confirm audit logs record token use without full token material.

## Troubleshooting

| Symptom                         | Fix                                                                                  |
| ------------------------------- | ------------------------------------------------------------------------------------ |
| `Upload skipped: no auth/token` | Set `DEVDOCTOR_PROJECT_TOKEN` or run `devdoctor login`.                              |
| HTTP 401                        | Token/session is missing, expired, revoked, or malformed.                            |
| HTTP 403                        | Token/session is not scoped to the route org/project.                                |
| HTTP 400 forbidden sensitivity  | Remove unsupported evidence or update the provider to emit safe structured evidence. |
| No dashboard run                | Confirm org/project IDs and check the CLI stderr upload message.                     |

## Related Pages

- [Project Tokens](../dashboard/overview.md#project-tokens)
- [Privacy And Security](../security/privacy.md)
- [API Overview](../api/overview.md)
