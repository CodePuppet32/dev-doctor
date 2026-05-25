# Local Quickstart

Last reviewed: 2026-05-24  
Status: controlled beta

Run DevDoctor locally with no upload, no login, and no dashboard dependency.

## Who This Page Is For

Developers who want immediate setup feedback in a repository.

## Prerequisites

- DevDoctor CLI installed.
- A repository with or ready for `.devdoctor.yml`.

## 1. Initialize The Repo

```bash
devdoctor init
```

For Python-first repos:

```bash
devdoctor init --stack python
```

If `.devdoctor.yml` already exists, `init` does not overwrite it unless you use:

```bash
devdoctor init --overwrite
```

## 2. Review The Config

Open `.devdoctor.yml` and confirm:

- providers are expected for the repo;
- required env keys are key names only;
- repo-defined commands are safe to show other contributors;
- no secrets or project tokens are present.

> Warning: `.devdoctor.yml` is a trust boundary. Do not place secrets, project
> tokens, CLI session tokens, DSNs, or private credentials in it.

## 3. Run Checks Without Upload

```bash
devdoctor check --no-upload
```

JSON output:

```bash
devdoctor check --json --no-upload
```

Filter to a provider or profile:

```bash
devdoctor check --provider python_runtime --no-upload
devdoctor check --profile api --no-upload
```

## 4. Review Setup And Fix Plans

```bash
devdoctor setup --no-upload
devdoctor fix --dry-run
```

Apply only safe non-destructive fixes:

```bash
devdoctor fix --yes
```

Fixes that require network, service start, repo command execution, destructive
changes, or global machine changes remain consent-gated or manual-only.

## Expected Output

Human output groups checks by domain and shows pass/fail/error state plus next
actions when a safe fix plan exists.

JSON output is stable for automation and includes `results`, evidence
sensitivity, provider IDs, categories, severity, and suggested fix metadata.

## Troubleshooting

| Symptom                      | Fix                                                            |
| ---------------------------- | -------------------------------------------------------------- |
| `.devdoctor.yml` not found   | Run `devdoctor init` in the repo root.                         |
| Invalid config               | Run `devdoctor ci validate --json` and fix the reported field. |
| Unknown provider or check ID | Use IDs from [Provider Reference](../providers/overview.md).   |
| Warnings fail CI             | Check whether `--strict` is being used.                        |

## Related Pages

- [`.devdoctor.yml` Reference](../config/devdoctor-yml.md)
- [CLI Command Reference](../cli/command-reference.md)
- [Provider Reference](../providers/overview.md)
- [Troubleshooting](../troubleshooting/overview.md)
