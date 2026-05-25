# Getting Started Overview

Last reviewed: 2026-05-24  
Status: controlled beta

DevDoctor helps teams make repositories setup-clean. The CLI runs local provider
checks, explains failures, generates consent-aware fix plans, and can optionally
upload sanitized results to a team dashboard.

## Who This Page Is For

Developers trying DevDoctor for the first time, team admins preparing a pilot,
and security reviewers who need the product loop before reading deeper docs.

## Prerequisites

- A local repository to inspect.
- A DevDoctor CLI binary or a source checkout.
- No SaaS login is required for local-only checks.

## Product Loop

```text
CLI check/setup
  -> local provider checks
  -> safe fix plans
  -> optional sanitized upload
  -> API ingestion
  -> Postgres persistence
  -> dashboard project health
  -> top failures
  -> team-level setup insights
```

## Core Guarantees

| Principle              | What It Means                                                                                       |
| ---------------------- | --------------------------------------------------------------------------------------------------- |
| Local-first            | `devdoctor check --no-upload` runs without SaaS login or project token.                             |
| Upload optional        | Upload needs config, a token/session, or `--upload`; `--no-upload` overrides all of it.             |
| No remote execution    | The SaaS does not send commands to developer machines or CI runners.                                |
| Consent-aware fixes    | Network installs, service starts, repo commands, and destructive work are not run silently.         |
| Privacy-first evidence | Env values, DSNs, tokens, raw output, and blocked evidence are not accepted by the hosted beta API. |

## Supported Areas

- Node runtime checks and package-manager detection.
- npm, pnpm, and yarn lockfile/package-manager behavior.
- Python runtime, virtual environments, package managers, pyproject metadata,
  quality tooling, frameworks, migrations, and workspaces.
- Docker Compose service checks.
- Env file key checks without value upload.
- Postgres and Redis local TCP readiness.
- Git repo metadata with remote credential redaction.
- Monorepo profiles.
- GitHub Action PR checks.
- Optional sanitized upload to the dashboard.

## First Run

```bash
devdoctor init
devdoctor check --no-upload
devdoctor setup
```

Use `devdoctor init --stack python` when the repo is Python-first and automatic
detection is not enough.

## Related Pages

- [Installation](installation.md)
- [Local Quickstart](quickstart-local.md)
- [Team Upload Quickstart](quickstart-team-upload.md)
- [CLI Command Reference](../cli/command-reference.md)
- [Privacy And Security](../security/privacy.md)
