# Supported Stacks

Last reviewed: 2026-05-24  
Status: controlled beta reference

This page summarizes current built-in support. It does not list deferred
features as stable.

## Supported

| Area           | Current Support                                                                    |
| -------------- | ---------------------------------------------------------------------------------- |
| Node           | `package.json`, Node version hints, version check.                                 |
| npm/pnpm/yarn  | Lockfile detection, package manager executable availability, install plan.         |
| Corepack       | Supported indirectly through repo package-manager metadata; no dedicated check ID. |
| Python runtime | Python executable, version constraints, version source detection.                  |
| uv             | Detection, availability, lockfile, `uv sync --dev` plan.                           |
| Poetry         | Detection, availability, lockfile, `poetry install` plan.                          |
| pip            | Requirements detection, availability, install plan.                                |
| pip-tools      | Input/compiled requirements consistency.                                           |
| Conda/mamba    | Detection from env files and conservative env create plans.                        |
| PDM/Hatch      | Detection and conservative install/env plans.                                      |
| Django         | `manage.py`, dependency signals, migrations, system-check plan.                    |
| FastAPI        | Dependency and simple entrypoint detection.                                        |
| Flask          | Dependency, `FLASK_APP`, and factory detection.                                    |
| Docker Compose | Compose file detection, daemon check, configured service and health checks.        |
| Env files      | Required key presence and safe copy from example.                                  |
| Postgres       | Localhost TCP readiness.                                                           |
| Redis          | Localhost TCP readiness.                                                           |
| Git            | Repo root, redacted remote, hook check.                                            |
| Monorepos      | Profiles, Python workspaces, common `apps/`, `packages/`, `services/` shapes.      |
| GitHub Actions | Runner-local PR check with optional sanitized upload.                              |
| Slack          | Aggregate-only preview/send when explicitly configured.                            |
| API/OpenAPI    | Maintained beta contract for supported endpoints.                                  |

## Not Supported As Stable

- Remote shell execution.
- SaaS-supplied commands.
- Automatic fix PRs.
- SaaS-triggered GitHub execution.
- Billing code or marketplace functionality.
- Enterprise SSO/SAML/SCIM.
- Individual developer ranking or productivity analytics.
- Kubernetes provider.
- Slack interactive commands.

## Related Pages

- [Provider Reference](../providers/overview.md)
- [Known Limitations](known-limitations.md)
