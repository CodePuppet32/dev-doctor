# Troubleshooting

Last reviewed: 2026-05-24  
Status: controlled beta support guide

Use this page to route common install, CLI, auth, upload, dashboard, provider,
CI, and hosted deployment problems.

## Who This Page Is For

Developers, support engineers, pilot admins, and operators.

## Installation

| Symptom                   | Likely Cause                          | Fix                                                                  |
| ------------------------- | ------------------------------------- | -------------------------------------------------------------------- |
| `command not found`       | Binary directory is not on `PATH`.    | Add it to `PATH` or run the binary by absolute path.                 |
| Checksum mismatch         | Wrong or corrupted archive.           | Delete the archive and download again from the expected release.     |
| PowerShell blocks wrapper | Execution policy or unsigned wrapper. | Verify source; native binary does not require script policy changes. |
| macOS quarantine          | Downloaded unsigned beta binary.      | Verify checksum, then remove quarantine from the binary only.        |
| Linux permission denied   | Missing executable bit.               | Run `chmod +x ./devdoctor`.                                          |

## CLI

| Symptom                  | Fix                                                                               |
| ------------------------ | --------------------------------------------------------------------------------- |
| Config not found         | Run from repo root or create `.devdoctor.yml` with `devdoctor init`.              |
| Invalid `.devdoctor.yml` | Run `devdoctor ci validate --json` and fix the reported field.                    |
| Unknown provider         | Use IDs from [Provider Reference](../providers/overview.md).                      |
| Unknown check ID         | Use the known check IDs in [Config Reference](../config/devdoctor-yml.md#checks). |
| Profile not found        | Check `profiles` keys and pass `--profile <name>`.                                |
| JSON parsing issue       | Use `--json` and read stdout; upload messages are printed to stderr.              |
| Unexpected exit `1`      | Required checks failed or `--strict` promoted warnings.                           |

## Auth

| Symptom                     | Fix                                                                 |
| --------------------------- | ------------------------------------------------------------------- |
| `devdoctor login` times out | Approve the device code before `--timeout` expires.                 |
| Device code expired         | Run `devdoctor login` again.                                        |
| `auth status` says no token | Run `devdoctor login` or set `DEVDOCTOR_PROJECT_TOKEN` for upload.  |
| Wrong org/project           | Run `devdoctor project link --org <org-id> --project <project-id>`. |
| Need to clear session       | Run `devdoctor logout`.                                             |
| Token-store issue           | Check local user config directory permissions.                      |

## Upload

| Symptom                     | Fix                                                                                |
| --------------------------- | ---------------------------------------------------------------------------------- |
| Upload skipped              | Set upload config/token/session, or pass `--upload`.                               |
| `--no-upload` used          | Remove `--no-upload`; it always wins.                                              |
| No project token            | Create a scoped project token and store it outside the repo.                       |
| HTTP 401                    | Token/session is invalid, expired, missing, or revoked.                            |
| HTTP 403                    | Token/session lacks org/project access or scope.                                   |
| HTTP 400 validation         | Inspect payload shape and evidence sensitivity.                                    |
| Raw output rejected         | Do not emit `raw_output`; convert to structured safe evidence.                     |
| Sensitive evidence rejected | Remove env values, DSNs, tokens, local machine metadata, or developer identifiers. |
| Project link issue          | Verify `DEVDOCTOR_ORG_ID`, `DEVDOCTOR_PROJECT_ID`, or linked session metadata.     |

## Dashboard

| Symptom                 | Fix                                                          |
| ----------------------- | ------------------------------------------------------------ |
| No projects             | Create/seed a project or verify membership.                  |
| No runs                 | Run `devdoctor check --upload`.                              |
| Filters show nothing    | Clear query filters.                                         |
| Project token UI denied | Use maintainer/admin/owner role.                             |
| Audit access denied     | Use admin/owner role.                                        |
| Login fails             | Verify invite code, invite org ID, and invite role env vars. |

## Node

| Symptom                   | Fix                                                                                  |
| ------------------------- | ------------------------------------------------------------------------------------ |
| Wrong Node version        | Align `.devdoctor.yml`, `.nvmrc`, `.node-version`, `.tool-versions`, or `mise.toml`. |
| Package manager not found | Install npm/pnpm/yarn or update `package_manager`.                                   |
| Lockfile mismatch         | Confirm only the intended lockfile is present.                                       |
| Corepack issue            | Enable Corepack locally if the repo relies on package-manager shims.                 |

## Python

| Symptom                           | Fix                                                                |
| --------------------------------- | ------------------------------------------------------------------ |
| Python version mismatch           | Update runtime config or local Python version.                     |
| `.venv` missing                   | Review `python.venv.create` plan.                                  |
| venv inactive                     | Activate your project env or set `require_active: false`.          |
| uv/Poetry/pip missing             | Install the tool locally; DevDoctor does not install global tools. |
| Dependencies missing              | Review `python.dependencies.sync` plan.                            |
| FastAPI/Flask/Django not detected | Confirm dependencies or conventional entrypoint files exist.       |

## Docker

| Symptom              | Fix                                                        |
| -------------------- | ---------------------------------------------------------- |
| Docker not running   | Start Docker Desktop/daemon.                               |
| Compose file missing | Add or configure `compose_file`.                           |
| Service unhealthy    | Run `docker compose ps` and inspect service logs.          |
| Port conflict        | Change service port or stop the conflicting local process. |

## CI

| Symptom                    | Fix                                                     |
| -------------------------- | ------------------------------------------------------- |
| Action cannot download CLI | Verify action version and release artifacts.            |
| `ci validate` fails        | Fix `.devdoctor.yml`.                                   |
| Upload denied              | Verify token secret, API URL, org ID, and project ID.   |
| Secrets in workflow logs   | Remove debug echo steps and never print token env vars. |

## Hosted Deployment

| Symptom                          | Fix                                                                                        |
| -------------------------------- | ------------------------------------------------------------------------------------------ |
| API refuses startup: missing DB  | Set `DATABASE_URL`.                                                                        |
| Owner DB role rejected           | Use non-owner runtime `DATABASE_URL`; keep owner/migration role in `DATABASE_URL_MIGRATE`. |
| Missing token hash secret        | Set a non-default `TOKEN_HASH_SECRET` at least 32 chars.                                   |
| Redis/rate limit startup failure | Set `REDIS_URL` and `DEVDOCTOR_RATE_LIMIT_BACKEND=redis`.                                  |
| `/ready` returns 503             | Check Postgres connectivity and migrations.                                                |
| `/metrics` returns 404           | Provide valid `DEVDOCTOR_METRICS_TOKEN` bearer token.                                      |
| Slack send 409                   | Enable Slack delivery and set webhook URL, or use mock mode locally.                       |

## Related Pages

- [Installation](../getting-started/installation.md)
- [CLI Command Reference](../cli/command-reference.md)
- [Deployment And Operations](../deployment/overview.md)
- [Privacy And Security](../security/privacy.md)
