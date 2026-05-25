# `.devdoctor.yml` Reference

Last reviewed: 2026-05-24  
Status: version 1 controlled beta schema

`.devdoctor.yml` is repo-owned configuration. It selects providers, checks,
profiles, required env keys, services, reporting behavior, and consent-gated
commands.

## Who This Page Is For

Developers creating repo configs, platform teams standardizing checks, and
security reviewers inspecting the repo trust boundary.

## Prerequisites

- DevDoctor CLI installed.
- A repository root where `.devdoctor.yml` will live.
- Familiarity with the provider/check IDs in [Provider Reference](../providers/overview.md).

## Trust Boundary

> Warning: Do not store secrets, project tokens, CLI session tokens, DSNs, API
> keys, or private credentials in `.devdoctor.yml`.

> Privacy: Env checks use key names. Env values are not required for upload and
> are rejected by the hosted beta API.

Repo-defined commands require consent. Prefer structured `argv` commands over
shell scripts. Shell execution must be explicit.

## Top-Level Shape

| Field             | Required | Purpose                                                             |
| ----------------- | -------- | ------------------------------------------------------------------- |
| `version`         | yes      | Schema version. Current value: `1`.                                 |
| `project`         | yes      | Project name and optional owner.                                    |
| `requires`        | no       | DevDoctor version and capability expectations.                      |
| `providers`       | no       | Enabled provider IDs.                                               |
| `rule_packs`      | no       | Built-in or policy rule-pack references.                            |
| `profiles`        | no       | Monorepo profile roots with provider/check subsets.                 |
| `runtime`         | no       | Node and Python runtime expectations.                               |
| `package_manager` | no       | Node package-manager policy.                                        |
| `python`          | no       | Python environment, package manager, quality, and framework config. |
| `services`        | no       | Docker/local service definitions.                                   |
| `env`             | no       | Env files and required key names.                                   |
| `commands`        | no       | Consent-gated repo commands.                                        |
| `checks`          | no       | Check ID and severity policy.                                       |
| `reporting`       | no       | Optional upload settings and privacy toggles.                       |

Unknown top-level fields are errors unless the key starts with `x-`. Unknown
nested fields are errors. Unknown provider IDs, check IDs, rule-pack sources,
risks, approval modes, and Python manager names are validation errors.

## Required Fields

Minimal valid config:

```yaml
version: 1

project:
  name: payments-api
```

In practice, most repos should select providers and checks explicitly.

## Extension Fields

Top-level `x-*` fields are allowed and stripped before strict decoding:

```yaml
x-owner-note: "internal rollout metadata"
```

Use `x-*` only for forward-compatible metadata. It does not affect CLI behavior.

## Providers

```yaml
providers:
  enabled:
    - node
    - package_managers
    - env_files
    - git
```

Known provider IDs:

| ID                       | Purpose                                                         |
| ------------------------ | --------------------------------------------------------------- |
| `node`                   | Node runtime detection and version check.                       |
| `package_managers`       | npm/pnpm/yarn lockfile and executable checks.                   |
| `docker_compose`         | Docker daemon, Compose service config, service health.          |
| `env_files`              | Required env key checks and safe `.env` copy plan.              |
| `postgres`               | Localhost PostgreSQL TCP readiness.                             |
| `redis`                  | Localhost Redis TCP readiness.                                  |
| `git`                    | Git repo metadata and hook checks.                              |
| `python_runtime`         | Python project/runtime/version checks.                          |
| `python_environment`     | `.venv`, active env, and Git ignore checks.                     |
| `python_package_manager` | uv, Poetry, pip, pip-tools, Conda, mamba, PDM, Hatch detection. |
| `pyproject`              | Basic `pyproject.toml` metadata checks.                         |
| `python_quality`         | Ruff, pytest, typecheck, pre-commit checks and command plans.   |
| `python_framework`       | Django, FastAPI, Flask detection.                               |
| `python_migrations`      | Django/Alembic/Flask-Migrate migration status signals.          |
| `python_workspace`       | Python monorepo/workspace/profile/devcontainer signals.         |

## Rule Packs

```yaml
rule_packs:
  - id: devdoctor.node
    version: "0.1.x"
    source: builtin
```

Known sources: `builtin`, `org_policy`, `third_party`.

Built-in rule packs:

- `devdoctor.node`
- `devdoctor.docker_compose`
- `devdoctor.env_files`
- `devdoctor.postgres`
- `devdoctor.redis`
- `devdoctor.git`
- `devdoctor.python`
- `devdoctor.python.quality`
- `devdoctor.python.web`

## Checks

```yaml
checks:
  - id: node.version
    severity: error
```

Known severities: `info`, `warning`, `error`, `critical`.

Known check IDs:

```text
node.version
package_manager.detected
package_manager.version
docker.running
docker.compose
docker.compose_service
docker_compose.service_health
env.required
ports.available
git.hooks_installed
postgres.ready
redis.ready
python.project.detected
python.runtime.available
python.version
python.version_source
python.venv.exists
python.venv.active
python.venv.matches_project
python.venv.ignored_by_git
python.package_manager.detected
python.package_manager.available
python.lockfile.present
python.dependencies.installed
python.dependencies.lock_consistent
python.pyproject.present
python.pyproject.valid
python.requires_python.present
python.tooling.configured
python.ruff.configured
python.ruff.available
python.pytest.configured
python.pytest.available
python.typecheck.configured
python.precommit.configured
python.django.detected
python.django.manage_py.present
python.fastapi.detected
python.flask.detected
python.migrations.detected
python.alembic.config_present
python.django.migrations.present
python.migrations.status_command.available
python.workspace.detected
python.workspace.members.detected
python.profile.root.valid
devcontainer.detected
```

`docker.compose` is accepted by config validation for compatibility, but the
current Docker Compose provider emits `docker.compose_service` and
`docker_compose.service_health`.

## Runtime Config

```yaml
runtime:
  node:
    version: "20.x"
    required: true
    sources:
      - package_json_engines
  python:
    version: ">=3.11,<3.13"
    sources:
      - pyproject_requires_python
      - python_version_file
      - runtime_txt
      - tool_versions
      - mise_toml
    required: true
```

Node version hints can come from `package.json` engines, `.nvmrc`,
`.node-version`, `.tool-versions`, and `mise.toml`. Python version hints can
come from config, `.python-version`, `pyproject.toml` `requires-python`,
`runtime.txt`, `.tool-versions`, and `mise.toml`.

## Node Package Manager

```yaml
package_manager:
  name: pnpm
  preferred: pnpm
  version: "9.x"
  required: true
```

Supported names: `npm`, `pnpm`, `yarn`.

## Python Config

```yaml
python:
  environment:
    manager: auto
    path: ".venv"
    require_active: true
  package_manager:
    preferred: uv
    allowed:
      - uv
      - poetry
      - pip
      - pip_tools
  dependency_groups:
    include:
      - default
      - dev
  quality:
    lint:
      tool: ruff
      command:
        argv: ["uv", "run", "ruff", "check", "."]
        risk: repo_command_requires_consent
    test:
      tool: pytest
      command:
        argv: ["uv", "run", "pytest"]
        risk: repo_command_requires_consent
    typecheck:
      tool: pyright
      command:
        argv: ["uv", "run", "pyright"]
        risk: repo_command_requires_consent
  frameworks:
    detect:
      - django
      - fastapi
      - flask
```

Python environment managers: `auto`, `uv`, `venv`, `conda`. Python package
managers: `auto`, `uv`, `poetry`, `pip`, `pip_tools`, `conda`, `mamba`, `pdm`,
`hatch`; `allowed` excludes `auto`.

Conda, mamba, PDM, and Hatch support is conservative. Detection and manual or
consent-required plans are supported; DevDoctor does not install global tools
or activate shells automatically.

## Services

```yaml
services:
  postgres:
    runtime: docker_compose
    compose_file: docker-compose.yml
    service: postgres
    port: 5432
    healthcheck:
      command:
        argv: ["pg_isready", "-h", "localhost", "-p", "5432"]
      timeout_seconds: 5
```

Supported service runtimes: `docker_compose`, `local_process`.

## Env Files

```yaml
env:
  files:
    - .env
  example_file: .env.example
  required:
    - DATABASE_URL
    - REDIS_URL
  upload_key_names: false
```

DevDoctor checks key presence. It does not need env values for upload. The
hosted beta API rejects values that look like DSNs or tokens even when evidence
is mislabeled.

## Commands, Risk, And Approval

```yaml
commands:
  install:
    command:
      argv: ["pnpm", "install"]
    cwd: "."
    requires_network: true
    risk: network_or_install_requires_consent
    approval: first_run
```

Shell execution must be explicit:

```yaml
commands:
  legacy-check:
    command:
      shell: true
      script: "make doctor"
    cwd: "."
    requires_network: false
    risk: repo_command_requires_consent
    approval: every_run
```

Risk values:

- `read_only`
- `local_write_non_destructive`
- `repo_command_requires_consent`
- `network_or_install_requires_consent`
- `service_start_requires_consent`
- `global_machine_change_requires_consent`
- `destructive_requires_typed_confirmation`
- `manual_only`
- `unsupported`

Approval values:

- `not_required`
- `first_run`
- `always`
- `typed`
- `manual_only`
- `every_run`
- `never`

Repo-defined commands are not treated as automatic just because they declare
`not_required`.

## Profiles

Profiles narrow checks for monorepos:

```yaml
profiles:
  api:
    root: apps/api
    providers:
      - python_runtime
      - python_environment
      - python_package_manager
      - pyproject
    checks:
      - id: python.runtime.available
        severity: error
      - id: python.profile.root.valid
        severity: error
  web:
    root: apps/web
    providers:
      - node
      - package_managers
    checks:
      - id: node.version
        severity: error
      - id: package_manager.detected
        severity: error
```

Run:

```bash
devdoctor check --profile api --no-upload
devdoctor setup --profile web --no-upload
```

If profiles exist and the runner requires explicit selection for mixed
monorepos, pass `--profile`.

## Reporting And Upload

```yaml
reporting:
  upload_results: false
  upload_machine_name: false
  upload_username: false
  upload_env_key_names: false
  upload_dependency_names: false
  api_url: https://api.devdoctor.example
  org_id: <org-id>
  project_id: <project-id>
  project_slug: payments-api
```

Do not store `DEVDOCTOR_PROJECT_TOKEN` in config. Use environment variables,
CI secrets, or the CLI auth store.

Upload setting precedence is documented in
[Team Upload Quickstart](../getting-started/quickstart-team-upload.md).

## Complete Node And Docker Example

```yaml
version: 1

project:
  name: payments-api
  owner: platform

requires:
  devdoctor: ">=0.1.0"
  capabilities:
    - node.version
    - package_manager.detected
    - docker.compose
    - env.required
    - ports.available

providers:
  enabled:
    - node
    - package_managers
    - docker_compose
    - env_files
    - postgres
    - redis
    - git

rule_packs:
  - id: devdoctor.node
    version: "0.1.x"
    source: builtin
  - id: devdoctor.docker_compose
    version: "0.1.x"
    source: builtin
  - id: devdoctor.env_files
    version: "0.1.x"
    source: builtin
  - id: devdoctor.postgres
    version: "0.1.x"
    source: builtin
  - id: devdoctor.redis
    version: "0.1.x"
    source: builtin

runtime:
  node:
    version: "20.x"
    required: true

package_manager:
  name: pnpm
  version: "9.x"
  required: true

services:
  postgres:
    runtime: docker_compose
    compose_file: docker-compose.yml
    service: postgres
    port: 5432
  redis:
    runtime: docker_compose
    compose_file: docker-compose.yml
    service: redis
    port: 6379

env:
  files:
    - .env
  example_file: .env.example
  required:
    - DATABASE_URL
    - REDIS_URL
  upload_key_names: false

commands:
  install:
    command:
      argv: ["pnpm", "install"]
    cwd: "."
    requires_network: true
    risk: network_or_install_requires_consent
    approval: first_run

checks:
  - id: node.version
    severity: error
  - id: package_manager.detected
    severity: error
  - id: package_manager.version
    severity: warning
  - id: docker.running
    severity: error
  - id: docker.compose_service
    severity: error
  - id: docker_compose.service_health
    severity: error
  - id: postgres.ready
    severity: error
  - id: redis.ready
    severity: warning
  - id: env.required
    severity: error

reporting:
  upload_results: false
  upload_machine_name: false
  upload_username: false
  upload_env_key_names: false
```

## Complete Python uv/FastAPI Example

```yaml
version: 1

project:
  name: python-api
  owner: platform

providers:
  enabled:
    - python_runtime
    - python_environment
    - python_package_manager
    - pyproject
    - python_quality
    - python_framework
    - python_migrations
    - python_workspace
    - env_files
    - git

rule_packs:
  - id: devdoctor.python
    version: "0.1.x"
    source: builtin
  - id: devdoctor.python.quality
    version: "0.1.x"
    source: builtin
  - id: devdoctor.python.web
    version: "0.1.x"
    source: builtin
  - id: devdoctor.env_files
    version: "0.1.x"
    source: builtin

runtime:
  python:
    version: ">=3.11,<3.13"
    required: true

python:
  environment:
    manager: auto
    path: ".venv"
    require_active: true
  package_manager:
    preferred: uv
    allowed: [uv, poetry, pip, pip_tools]
  dependency_groups:
    include: [default, dev]
  quality:
    lint:
      tool: ruff
      command:
        argv: ["uv", "run", "ruff", "check", "."]
        risk: repo_command_requires_consent
    test:
      tool: pytest
      command:
        argv: ["uv", "run", "pytest"]
        risk: repo_command_requires_consent
    typecheck:
      tool: pyright
      command:
        argv: ["uv", "run", "pyright"]
        risk: repo_command_requires_consent
  frameworks:
    detect: [django, fastapi, flask]

services: {}

env:
  files: [.env]
  example_file: .env.example
  required: []
  upload_key_names: false

checks:
  - id: python.runtime.available
    severity: error
  - id: python.version
    severity: error
  - id: python.venv.exists
    severity: error
  - id: python.package_manager.detected
    severity: error
  - id: python.package_manager.available
    severity: error
  - id: python.lockfile.present
    severity: warning
  - id: python.pyproject.valid
    severity: error
  - id: python.fastapi.detected
    severity: info
  - id: env.required
    severity: error

reporting:
  upload_results: false
  upload_machine_name: false
  upload_username: false
  upload_env_key_names: false
  upload_dependency_names: false
```

## Related Pages

- [Provider Reference](../providers/overview.md)
- [CLI Command Reference](../cli/command-reference.md)
- [Examples](../examples/overview.md)
- Existing schema doc: [Config Schema](../config-schema.md)
