# GitHub Action

Last reviewed: 2026-05-24  
Status: controlled beta action

The DevDoctor GitHub Action runs the CLI inside GitHub Actions. The SaaS does
not trigger execution, does not send commands to the runner, and does not open
automatic fix PRs.

## Who This Page Is For

Repository maintainers adding DevDoctor checks to pull requests.

## Prerequisites

- `.devdoctor.yml` in the repository.
- GitHub Actions enabled.
- Optional `DEVDOCTOR_PROJECT_TOKEN` secret for upload.

## Action Inputs

| Input               | Default       | Purpose                                                   |
| ------------------- | ------------- | --------------------------------------------------------- |
| `version`           | `v0.1.0-beta` | Release version to download when `cli-path` is unset.     |
| `cli-path`          | empty         | Existing DevDoctor binary path, useful for source builds. |
| `working-directory` | `.`           | Repo subdirectory to check.                               |
| `upload`            | `"false"`     | Set `"true"` to upload sanitized results.                 |
| `api-url`           | empty         | API URL used only when upload is true.                    |
| `org-id`            | empty         | Org ID used only when upload is true.                     |
| `project-id`        | empty         | Project ID used only when upload is true.                 |

## Outputs

- `status`
- `passed_count`
- `failed_count`
- `warning_count`
- `dashboard_url`
- `summary_path`

## Default No-Upload Workflow

```yaml
name: DevDoctor

on:
  pull_request:
  push:
    branches: ["main"]

permissions:
  contents: read

jobs:
  devdoctor:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: devdoctor/devdoctor/actions/devdoctor-check@v0.1.0-beta
        with:
          version: v0.1.0-beta
          upload: "false"
```

## Upload-Enabled Workflow

```yaml
name: DevDoctor

on:
  pull_request:
  push:
    branches: ["main"]

permissions:
  contents: read

jobs:
  devdoctor:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: devdoctor/devdoctor/actions/devdoctor-check@v0.1.0-beta
        env:
          DEVDOCTOR_PROJECT_TOKEN: ${{ secrets.DEVDOCTOR_PROJECT_TOKEN }}
        with:
          version: v0.1.0-beta
          upload: "true"
          api-url: https://api.devdoctor.example
          org-id: ${{ vars.DEVDOCTOR_ORG_ID }}
          project-id: ${{ vars.DEVDOCTOR_PROJECT_ID }}
```

## Node Repository Example

```yaml
jobs:
  devdoctor:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .node-version
          cache: pnpm
      - uses: devdoctor/devdoctor/actions/devdoctor-check@v0.1.0-beta
        with:
          upload: "false"
```

## Python Repository Example

```yaml
jobs:
  devdoctor:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - uses: astral-sh/setup-uv@v4
      - uses: devdoctor/devdoctor/actions/devdoctor-check@v0.1.0-beta
        with:
          upload: "false"
```

## Mixed Monorepo Example

```yaml
jobs:
  devdoctor-api:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: devdoctor/devdoctor/actions/devdoctor-check@v0.1.0-beta
        with:
          working-directory: .
          upload: "false"
```

Use profiles in `.devdoctor.yml` and run profile-specific checks locally before
deciding whether to split CI jobs.

## How The Action Fails PRs

The action:

1. resolves the CLI binary;
2. verifies release checksums when downloading;
3. runs `devdoctor ci validate --json`;
4. runs `devdoctor check --json --no-upload` by default;
5. writes a step summary;
6. fails the job if the summarized status is `fail`.

## Secret Handling

- Store `DEVDOCTOR_PROJECT_TOKEN` only in GitHub Actions secrets.
- Do not echo token values.
- Prefer no-upload mode until the local output has been reviewed.
- Optional upload uses only the project token provided to the runner.

## Troubleshooting

| Symptom            | Fix                                                        |
| ------------------ | ---------------------------------------------------------- |
| Unsupported runner | Use Linux x64/ARM64, macOS x64/ARM64, or Windows x64.      |
| Release not found  | Verify `version` and release artifact names.               |
| Checksum mismatch  | Do not run the binary; retry from the expected release.    |
| Upload 401/403     | Rotate token and verify org/project IDs.                   |
| No dashboard URL   | Upload may be false or API did not return a dashboard URL. |

## Related Pages

- [CI Quickstart](../getting-started/quickstart-ci.md)
- [Privacy And Security](../security/privacy.md)
- Existing action doc: [GitHub Action PR Check](../github-action.md)
