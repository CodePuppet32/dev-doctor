# CLI Command Reference

Last reviewed: 2026-05-24  
Status: generated from Cobra command definitions because Go is not available in
this local validation environment.

The DevDoctor CLI is local-first. Commands that inspect repositories work
without login or upload. Optional upload is available for `check` and `setup`
only.

## Who This Page Is For

Developers, CI maintainers, support engineers, and platform teams scripting
DevDoctor.

## Global Behavior

```bash
devdoctor [command]
devdoctor --version
```

The root command exposes these commands:

- `init`
- `check`
- `setup`
- `fix`
- `ci validate`
- `login`
- `logout`
- `auth status`
- `auth logout`
- `whoami`
- `orgs list`
- `projects list`
- `project link`
- `version`
- `doctor`
- `self-check`
- `sync`

## Exit Codes

| Code | Name                   | Meaning                                                              |
| ---- | ---------------------- | -------------------------------------------------------------------- |
| `0`  | OK                     | Command completed.                                                   |
| `1`  | Required checks failed | A required check failed, or `--strict` promoted warnings to failure. |
| `2`  | Internal error         | Runtime error outside config validation/upload/fix policy.           |
| `3`  | Invalid config         | `.devdoctor.yml` is missing, invalid, or references unknown IDs.     |
| `4`  | Upload failed          | Explicit `--upload` was requested and upload failed.                 |
| `5`  | Unsafe fix refused     | Reserved for unsafe fix refusal.                                     |
| `6`  | Unsupported capability | Reserved for unsupported capability paths.                           |

## Environment Variables

| Variable                  | Used By                       | Purpose                                                  |
| ------------------------- | ----------------------------- | -------------------------------------------------------- |
| `DEVDOCTOR_API_URL`       | `login`, upload, API examples | API base URL. Defaults to `http://localhost:4000`.       |
| `DEVDOCTOR_ORG_ID`        | upload                        | Upload org ID.                                           |
| `DEVDOCTOR_PROJECT_ID`    | upload                        | Upload project ID.                                       |
| `DEVDOCTOR_PROJECT_SLUG`  | upload                        | Display slug when project ID is available.               |
| `DEVDOCTOR_PROJECT_TOKEN` | upload, `auth status`         | Scoped project token. Takes precedence over CLI session. |
| `VIRTUAL_ENV`             | Python provider               | Detect active virtual environment.                       |
| `CONDA_PREFIX`            | Python provider               | Detect active Conda environment.                         |
| `FLASK_APP`               | Python framework provider     | Detect Flask app signal.                                 |

## Upload Rules

- `--no-upload` always wins.
- `--upload` requests upload and treats upload failure as exit code `4`.
- Configured upload or token/session upload is non-blocking unless `--upload`
  was explicit.
- Upload uses sanitized payloads built by the CLI and accepted or rejected by
  the API sensitivity policy.
- Env values, DSNs, tokens, raw output, and blocked evidence must not be
  uploaded.

## JSON Output

`check`, `fix`, `ci validate`, and `version` support JSON output. JSON is the
recommended automation format.

## `devdoctor init`

Generates a starter `.devdoctor.yml` in the current directory.

### Syntax

```bash
devdoctor init [flags]
```

### Flags

| Flag                | Default   | Purpose                                                                 |
| ------------------- | --------- | ----------------------------------------------------------------------- |
| `--overwrite`       | `false`   | Replace an existing `.devdoctor.yml`.                                   |
| `--stack`           | `auto`    | Stack hint: `auto`, `node`, or `python`.                                |
| `--profile`         | `backend` | Project profile hint. Present in help, currently not used by rendering. |
| `--non-interactive` | `true`    | Run without prompts. Present for deterministic init.                    |

### Examples

```bash
devdoctor init
devdoctor init --stack python
devdoctor init --stack node --overwrite
```

### Privacy

`init` reads local repo files to detect stack hints and writes `.devdoctor.yml`.
It does not upload.

### Common Errors

| Error                           | Fix                                          |
| ------------------------------- | -------------------------------------------- |
| `.devdoctor.yml already exists` | Review the file or rerun with `--overwrite`. |
| Internal filesystem error       | Confirm the repo directory is writable.      |

## `devdoctor check`

Runs local provider checks against the current repository.

### Syntax

```bash
devdoctor check [flags]
```

### Flags

| Flag          | Default | Purpose                                 |
| ------------- | ------- | --------------------------------------- |
| `--json`      | `false` | Emit stable JSON output.                |
| `--upload`    | `false` | Upload a sanitized check-run report.    |
| `--no-upload` | `false` | Disable upload for this run.            |
| `--category`  | empty   | Run checks for one category.            |
| `--provider`  | empty   | Run checks implemented by one provider. |
| `--profile`   | empty   | Run checks for a configured profile.    |
| `--strict`    | `false` | Treat warnings as failures.             |

### Examples

```bash
devdoctor check --no-upload
devdoctor check --json --no-upload
devdoctor check --profile api --no-upload
devdoctor check --provider python_runtime --no-upload
devdoctor check --category python --strict --no-upload
devdoctor check --upload
```

### Output

Human output groups checks by domain and prints next actions when a fix is
available. JSON output includes check ID, status, severity, category, provider
metadata, evidence sensitivity, and suggested fix metadata.

### Auth Requirements

No auth is required for local checks. Upload requires a project token,
configured upload settings, or a linked CLI session.

### Common Failures

| Failure                         | Meaning                                                  |
| ------------------------------- | -------------------------------------------------------- |
| Exit `1`                        | Required check failed, or `--strict` promoted a warning. |
| Exit `3`                        | `.devdoctor.yml` missing or invalid.                     |
| Exit `4`                        | Explicit `--upload` failed.                              |
| `Upload skipped: no auth/token` | Local checks ran; upload settings are incomplete.        |

## `devdoctor setup`

Runs checks and prints a consent-aware setup plan.

### Syntax

```bash
devdoctor setup [flags]
```

### Flags

| Flag          | Default | Purpose                             |
| ------------- | ------- | ----------------------------------- |
| `--yes`       | `false` | Apply safe non-destructive fixes.   |
| `--upload`    | `false` | Upload a sanitized setup report.    |
| `--no-upload` | `false` | Disable upload for this run.        |
| `--profile`   | empty   | Run setup for a configured profile. |

### Examples

```bash
devdoctor setup --no-upload
devdoctor setup --profile api --no-upload
devdoctor setup --yes --no-upload
devdoctor setup --upload
```

### Privacy

Setup can upload the same sanitized check-run style payload as `check` when
upload is enabled. `--no-upload` disables it.

### Common Failures

Same as `check`: invalid config returns exit `3`, required failures return
exit `1`, and explicit upload failure returns exit `4`.

## `devdoctor fix`

Generates or applies safe fix plans.

### Syntax

```bash
devdoctor fix [flags]
```

### Flags

| Flag        | Default | Purpose                                             |
| ----------- | ------- | --------------------------------------------------- |
| `--dry-run` | `false` | Only print the fix plan.                            |
| `--yes`     | `false` | Apply safe non-destructive fixes without prompting. |
| `--json`    | `false` | Emit stable JSON output.                            |
| `--profile` | empty   | Generate fixes for a configured profile.            |

### Examples

```bash
devdoctor fix --dry-run
devdoctor fix --json
devdoctor fix --profile api --dry-run
devdoctor fix --yes
```

### Upload Behavior

`fix` does not upload.

### Consent Behavior

Safe local non-destructive fixes may be applied with `--yes`. Network installs,
service starts, repo commands, destructive actions, global machine changes, and
manual-only steps are not applied silently.

## `devdoctor ci validate`

Validates `.devdoctor.yml` for CI.

### Syntax

```bash
devdoctor ci validate [flags]
```

### Flags

| Flag     | Default | Purpose           |
| -------- | ------- | ----------------- |
| `--json` | `false` | Emit JSON output. |

### Examples

```bash
devdoctor ci validate
devdoctor ci validate --json
```

### Output

Human success:

```text
.devdoctor.yml is valid
```

JSON success:

```json
{ "valid": true }
```

JSON failure includes `valid: false` and an error string, then exits `3`.

## `devdoctor login`

Authenticates the CLI with the optional SaaS control plane.

### Syntax

```bash
devdoctor login [flags]
```

### Flags

| Flag        | Default                                        | Purpose                    |
| ----------- | ---------------------------------------------- | -------------------------- |
| `--api-url` | `DEVDOCTOR_API_URL` or `http://localhost:4000` | API URL.                   |
| `--timeout` | `2m`                                           | Maximum wait for approval. |

### Examples

```bash
devdoctor login
devdoctor login --api-url https://api.devdoctor.example --timeout 5m
```

### Flow

1. Starts device auth with `POST /v1/auth/device/start`.
2. Prints verification URL and user code.
3. Polls `POST /v1/auth/device/poll`.
4. Stores the returned `ddc_` session token in the local auth store.

### Privacy

Login does not run checks or upload results. It stores a local bearer session;
clear it with `devdoctor logout`.

## `devdoctor logout`

Clears the local DevDoctor CLI session and attempts server-side logout when a
session token exists.

```bash
devdoctor logout
```

Use `devdoctor auth logout` for the same logout subcommand under `auth`.

## `devdoctor auth status`

Shows the current auth context.

```bash
devdoctor auth status
```

If `DEVDOCTOR_PROJECT_TOKEN` is set, it reports project-token env var as the
source and does not treat the CLI as logged in. If a CLI session exists, it
prints API URL, linked org/project, user/actor details when `whoami` succeeds,
and login state.

## `devdoctor whoami`

Alias-style command using the same implementation as `auth status`.

```bash
devdoctor whoami
```

## `devdoctor orgs list`

Lists organizations visible to the logged-in CLI user.

```bash
devdoctor orgs list
```

Requires a local CLI session from `devdoctor login`. It calls `GET /v1/orgs`.

## `devdoctor projects list`

Lists projects visible in an organization.

```bash
devdoctor projects list --org <org-id>
```

### Flags

| Flag    | Default       | Purpose          |
| ------- | ------------- | ---------------- |
| `--org` | linked org ID | Organization ID. |

If no `--org` is provided, the command uses the org stored by
`devdoctor project link`.

## `devdoctor project link`

Stores the org/project selection in the local auth store.

```bash
devdoctor project link --org <org-id> --project <project-id>
```

### Flags

| Flag        | Required | Purpose          |
| ----------- | -------- | ---------------- |
| `--org`     | yes      | Organization ID. |
| `--project` | yes      | Project ID.      |

This command does not validate the remote project. It updates local auth-store
metadata used by upload settings.

## `devdoctor version`

Shows CLI version and build metadata.

```bash
devdoctor version
devdoctor version --json
devdoctor --version
```

`devdoctor --version` prints the short version. `devdoctor version` prints
version, commit, build date, release channel, Go version, and platform.

## `devdoctor doctor`

Shows local DevDoctor CLI environment status.

```bash
devdoctor doctor
devdoctor self-check
```

`self-check` is an alias for `doctor`.

Output includes CLI version, release channel, platform, API URL, project-token
env presence, auth-store path, CLI session presence, and linked org/project.

## `devdoctor sync`

Placeholder command for future upload policy workflows.

```bash
devdoctor sync
```

Current output:

```text
Sync is deferred until auth and upload policy are configured.
```

It does not upload or execute remote work.

## Related Pages

- [Exit Codes](../reference/exit-codes.md)
- [Environment Variables](../reference/environment-variables.md)
- [Configuration Reference](../config/devdoctor-yml.md)
- [Troubleshooting](../troubleshooting/overview.md)
