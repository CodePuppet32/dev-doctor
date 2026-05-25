# CI Quickstart

Last reviewed: 2026-05-24  
Status: controlled beta

Run DevDoctor inside GitHub Actions. The action executes the CLI in the runner;
the SaaS does not trigger execution and does not supply commands.

## Who This Page Is For

Repository maintainers adding setup checks to pull requests.

## Prerequisites

- `.devdoctor.yml` in the repository.
- GitHub Actions enabled.
- Optional project token if uploading sanitized results.

## Privacy-First PR Check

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

The action runs:

```bash
devdoctor ci validate --json
devdoctor check --json --no-upload
```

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

Store the project token as a GitHub Actions secret. Store org/project IDs as
repository variables.

## Step Summary

The action writes a GitHub Step Summary with status, pass/fail/warning counts,
top attention items, and a dashboard link when upload returns one.

## Troubleshooting

| Symptom                | Fix                                                                   |
| ---------------------- | --------------------------------------------------------------------- |
| Release download fails | Verify action `version` and release archive names.                    |
| Checksum fails         | Do not run the downloaded binary; retry from the expected release.    |
| `ci validate` fails    | Fix `.devdoctor.yml` before relying on check output.                  |
| Upload fails           | Confirm `DEVDOCTOR_PROJECT_TOKEN`, API URL, org ID, and project ID.   |
| Secrets printed        | Remove debug echo steps; DevDoctor examples never print token values. |

## Related Pages

- [GitHub Action](../integrations/github-action.md)
- [CLI Command Reference](../cli/command-reference.md#devdoctor-ci-validate)
- [Privacy And Security](../security/privacy.md)
