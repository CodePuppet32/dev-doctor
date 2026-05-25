# Provider Reference

Last reviewed: 2026-05-24  
Status: built-in provider reference for controlled beta

Providers detect local project facts, contribute checks, and produce structured
evidence with sensitivity labels. They run locally in the CLI.

## Who This Page Is For

Developers configuring `.devdoctor.yml`, platform teams evaluating coverage,
and contributors adding provider tests.

## Provider Matrix

| Provider ID              | Type             | Checks                                                                                                                                                                   | Fix Plans                                                                        |
| ------------------------ | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| `node`                   | language runtime | `node.version`                                                                                                                                                           | none                                                                             |
| `package_managers`       | package manager  | `package_manager.detected`, `package_manager.version`                                                                                                                    | `package_manager.install_deps`                                                   |
| `docker_compose`         | service runtime  | `docker.running`, `docker.compose_service`, `docker_compose.service_health`                                                                                              | `docker.compose_up`                                                              |
| `env_files`              | environment      | `env.required`                                                                                                                                                           | `env_file.create_from_example`                                                   |
| `postgres`               | database         | `postgres.ready`                                                                                                                                                         | none                                                                             |
| `redis`                  | database         | `redis.ready`                                                                                                                                                            | none                                                                             |
| `git`                    | repo             | `git.hooks_installed`                                                                                                                                                    | none                                                                             |
| `python_runtime`         | language runtime | `python.project.detected`, `python.runtime.available`, `python.version`, `python.version_source`                                                                         | `python.runtime.install_manual`                                                  |
| `python_environment`     | environment      | `python.venv.exists`, `python.venv.active`, `python.venv.matches_project`, `python.venv.ignored_by_git`                                                                  | `python.venv.create`                                                             |
| `python_package_manager` | package manager  | `python.package_manager.detected`, `python.package_manager.available`, `python.lockfile.present`, `python.dependencies.installed`, `python.dependencies.lock_consistent` | `python.dependencies.sync`                                                       |
| `pyproject`              | repo             | `python.pyproject.present`, `python.pyproject.valid`, `python.requires_python.present`, `python.tooling.configured`                                                      | none                                                                             |
| `python_quality`         | test/tooling     | `python.ruff.configured`, `python.ruff.available`, `python.pytest.configured`, `python.pytest.available`, `python.typecheck.configured`, `python.precommit.configured`   | `python.quality.ruff_check`, `python.quality.pytest`, `python.quality.typecheck` |
| `python_framework`       | repo             | `python.django.detected`, `python.django.manage_py.present`, `python.fastapi.detected`, `python.flask.detected`                                                          | `python.django.check`                                                            |
| `python_migrations`      | migration        | `python.migrations.detected`, `python.alembic.config_present`, `python.django.migrations.present`, `python.migrations.status_command.available`                          | `python.migrations.status`                                                       |
| `python_workspace`       | repo             | `python.workspace.detected`, `python.workspace.members.detected`, `python.profile.root.valid`, `devcontainer.detected`                                                   | none                                                                             |

## Node Provider

Provider ID: `node`  
Type: language runtime

Detects:

- `package.json`
- `package.json` `engines.node`
- `package.json` `packageManager`
- `.nvmrc`
- `.node-version`
- `.tool-versions` `nodejs`
- `mise.toml` Node value

Checks:

- `node.version`: runs read-only Node version detection and compares it with
  configured runtime policy.

Evidence:

- package JSON presence and name as repo metadata.
- version hint values as repo metadata.
- detected local runtime values as local machine metadata.

Fix plans: none.

Limitations:

- The provider does not install Node or change version-manager settings.
- Corepack behavior is covered indirectly through package-manager/package
  metadata and examples; there is no dedicated Corepack check ID in this beta.

## Package Manager Provider

Provider ID: `package_managers`  
Type: package manager

Detects:

- `pnpm-lock.yaml` -> `pnpm`
- `yarn.lock` -> `yarn`
- `package-lock.json` -> `npm`
- `package.json` `packageManager`

Checks:

- `package_manager.detected`
- `package_manager.version`

Fix plans:

- `package_manager.install_deps`

Risk:

- `network_or_install_requires_consent`

Consent:

- The install plan is manual/consent-required and is not run by `check`.

Limitations:

- The current provider checks executable availability by PATH. It does not run
  package manager version commands or install dependencies automatically.

## Docker Compose Provider

Provider ID: `docker_compose`  
Type: service runtime

Detects:

- `compose.yaml`
- `compose.yml`
- `docker-compose.yaml`
- `docker-compose.yml`

Checks:

- `docker.running`
- `docker.compose_service`
- `docker_compose.service_health`

Evidence:

- compose file name as repo metadata.
- service name as repo metadata.
- service state as local machine metadata.

Fix plans:

- `docker.compose_up`, previewing `docker compose [-f file] up -d`.

Risk:

- `service_start_requires_consent`

Consent:

- Service start is manual/consent-required. DevDoctor does not start services
  during `check`.

Limitations:

- Health inspection is best effort and depends on Docker CLI availability and
  Compose JSON output.

## Env Files Provider

Provider ID: `env_files`  
Type: environment

Detects:

- `.env`
- `.env.local`
- `.env.example`
- `.env.sample`

Checks:

- `env.required`

Evidence:

- key names and file presence only. Env values are not required and must not be
  uploaded.

Fix plans:

- `env_file.create_from_example`, copying an example file to the configured
  target only when safe.

Risk:

- `local_write_non_destructive`

Limitations:

- DevDoctor does not validate actual secret values or connect with them.

## Postgres Provider

Provider ID: `postgres`  
Type: database

Checks:

- `postgres.ready`

Behavior:

- Opens a localhost TCP connection to the configured Postgres service port.
- Uses service `postgres`, service `db`, or default port `5432`.

Evidence:

- port number as local machine metadata.
- `credentials_exposed: false` as public metadata.

Fix plans: none.

Privacy:

- No DSNs, usernames, passwords, or query output are emitted.

Limitations:

- This is readiness, not schema migration validation.
- It does not authenticate to the database.

## Redis Provider

Provider ID: `redis`  
Type: database

Checks:

- `redis.ready`

Behavior:

- Opens a localhost TCP connection to the configured Redis service port.
- Uses service `redis` or default port `6379`.

Evidence:

- port number as local machine metadata.
- `credentials_exposed: false` as public metadata.

Fix plans: none.

Limitations:

- This is readiness, not queue or Redis command validation.

## Git Provider

Provider ID: `git`  
Type: repo

Detects:

- `.git` directory.
- first remote URL from `.git/config`, with URL credentials redacted.

Checks:

- `git.hooks_installed`

Evidence:

- repo root as local machine metadata.
- redacted remote URL as repo metadata.

Fix plans: none.

Privacy:

- Remote URLs with embedded credentials are redacted before evidence emission.

## Python Runtime Provider

Provider ID: `python_runtime`  
Type: language runtime

Detects:

- `pyproject.toml`
- requirements files
- `setup.py`, `setup.cfg`
- `tox.ini`, `noxfile.py`
- `uv.lock`, `poetry.lock`
- `manage.py`
- `.python-version`
- `runtime.txt`
- `.tool-versions`
- `mise.toml`

Checks:

- `python.project.detected`
- `python.runtime.available`
- `python.version`
- `python.version_source`

Fix plans:

- `python.runtime.install_manual`

Risk:

- `manual_only`

Limitations:

- DevDoctor does not install global Python runtimes, pyenv, asdf, mise, or shell
  profile changes.

## Python Environment Provider

Provider ID: `python_environment`  
Type: environment

Detects:

- `.venv`
- `venv`
- active `VIRTUAL_ENV`
- active `CONDA_PREFIX`
- `.gitignore` entries for the configured venv path

Checks:

- `python.venv.exists`
- `python.venv.active`
- `python.venv.matches_project`
- `python.venv.ignored_by_git`

Fix plans:

- `python.venv.create`, previewing `python -m venv <path>` or `uv venv <path>`.

Risk:

- `local_write_non_destructive`

Limitations:

- DevDoctor prints activation guidance but does not activate shells.
- It does not delete or recreate environments automatically.

## Python Package Manager Provider

Provider ID: `python_package_manager`  
Type: package manager

Detects:

- `uv.lock`
- `poetry.lock`
- `pdm.lock`
- requirements files
- pip-tools input files
- `environment.yml` or `environment.yaml`
- `pyproject.toml` uv, Poetry, PDM, or Hatch signals

Checks:

- `python.package_manager.detected`
- `python.package_manager.available`
- `python.lockfile.present`
- `python.dependencies.installed`
- `python.dependencies.lock_consistent`

Fix plans:

- `python.dependencies.sync`

Supported sync previews:

| Manager       | Preview                                     |
| ------------- | ------------------------------------------- |
| uv            | `uv sync --dev`                             |
| Poetry        | `poetry install`                            |
| pip/pip-tools | `python -m pip install -r requirements.txt` |
| Conda         | `conda env create -f environment.yml`       |
| mamba         | `mamba env create -f environment.yml`       |
| PDM           | `pdm install`                               |
| Hatch         | `hatch env create`                          |

Risk:

- `network_or_install_requires_consent`

Limitations:

- Dependency installed status is best effort and avoids importing project code.

## Pyproject Provider

Provider ID: `pyproject`  
Type: repo

Detects and checks:

- `pyproject.toml` presence and basic structure.
- `project.requires-python`.
- dependency and optional dependency group counts.
- common tool sections for Ruff, pytest, mypy, pyright, uv, and Poetry.

Checks:

- `python.pyproject.present`
- `python.pyproject.valid`
- `python.requires_python.present`
- `python.tooling.configured`

Limitations:

- Parsing is intentionally basic and focused on onboarding signals, not a full
  TOML validation replacement.

## Python Quality Provider

Provider ID: `python_quality`  
Type: test/tooling

Detects:

- Ruff, pytest, mypy, pyright, basedpyright, coverage, uv, Poetry.
- `tox.ini`, `noxfile.py`.
- `.pre-commit-config.yaml` or `.pre-commit-config.yml`.

Checks:

- `python.ruff.configured`
- `python.ruff.available`
- `python.pytest.configured`
- `python.pytest.available`
- `python.typecheck.configured`
- `python.precommit.configured`

Fix plans:

- `python.quality.ruff_check`
- `python.quality.pytest`
- `python.quality.typecheck`

Risk:

- `repo_command_requires_consent`

Consent:

- Quality commands are repo commands and require explicit consent.

## Python Framework Provider

Provider ID: `python_framework`  
Type: repo

Detects:

- Django via `manage.py` or dependency signal.
- FastAPI via dependency signal or simple `FastAPI(` entrypoint patterns.
- Flask via dependency signal, `FLASK_APP`, `.flaskenv`, or app factory
  convention.

Checks:

- `python.django.detected`
- `python.django.manage_py.present`
- `python.fastapi.detected`
- `python.flask.detected`

Fix plans:

- `python.django.check`, previewing `python manage.py check`.

Risk:

- `repo_command_requires_consent`

## Python Migrations Provider

Provider ID: `python_migrations`  
Type: migration

Detects:

- Django migration packages.
- `alembic.ini` or `migrations/env.py`.
- `alembic` or `flask-migrate` dependency signals.

Checks:

- `python.migrations.detected`
- `python.alembic.config_present`
- `python.django.migrations.present`
- `python.migrations.status_command.available`

Fix plans:

- `python.migrations.status`, previewing `python manage.py showmigrations --plan`
  or `alembic current`.

Risk:

- `repo_command_requires_consent`

Privacy and safety:

- DevDoctor inspects migration status only after consent. It does not run
  mutating migrations, rollbacks, database resets, or Docker volume deletion.

## Python Workspace Provider

Provider ID: `python_workspace`  
Type: repo

Detects:

- multiple `pyproject.toml` files.
- uv workspace members.
- `apps/*`, `packages/*`, and `services/*` members.
- configured profile roots.
- Dev Container files.

Checks:

- `python.workspace.detected`
- `python.workspace.members.detected`
- `python.profile.root.valid`
- `devcontainer.detected`

Fix plans: none.

Limitations:

- Dev Container support is detection-only in this beta.

## Related Pages

- [`.devdoctor.yml` Reference](../config/devdoctor-yml.md)
- [Local Quickstart](../getting-started/quickstart-local.md)
- Existing Python guide: [Python Support](../python-support.md)
