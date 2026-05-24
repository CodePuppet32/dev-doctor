# GitHub Action PR Check

DevDoctor's GitHub Action runs the CLI inside GitHub Actions. It is not a
GitHub App, does not execute commands supplied by the SaaS, and does not open
fix PRs.

## Default Privacy-First Mode

```yaml
- uses: devdoctor/devdoctor/actions/devdoctor-check@v0.1.0-beta
  with:
    version: v0.1.0-beta
    upload: "false"
```

The action runs:

```bash
devdoctor ci validate --json
devdoctor check --json --no-upload
```

It writes a GitHub Step Summary and fails when required checks fail.

## Optional Upload

```yaml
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

Upload requires a scoped project token stored as a GitHub Actions secret. The
runner still executes the CLI locally and sends only sanitized results accepted
by the API.

## Outputs

- `status`
- `passed_count`
- `failed_count`
- `warning_count`
- `dashboard_url`
- `summary_path`

## Examples

See `examples/github-actions/` for Node/Docker, Python, mixed monorepo,
upload-enabled, and no-upload examples.

## Troubleshooting

- If install fails, verify the release tag and checksum file exist.
- If upload returns 401 or 403, rotate the project token and confirm org/project IDs.
- If `ci validate` fails, review `.devdoctor.yml` in the checked-out repo.
- If `check` fails without upload, this is a local setup signal, not a SaaS command.
