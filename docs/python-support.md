# Python Support

DevDoctor supports modern Python repositories through built-in providers. Python is not hardcoded into the core runner; it uses the same detect, check, fixer, capability, rule-pack, consent, and evidence contracts as the existing Node and Docker Compose providers.

## Supported Project Types

- Generic Python projects with `pyproject.toml`, `requirements.txt`, `requirements-dev.txt`, `setup.py`, `setup.cfg`, `tox.ini`, or `noxfile.py`.
- uv projects with `pyproject.toml`, `uv.lock`, `.python-version`, and simple uv workspace metadata.
- Poetry projects with `pyproject.toml` and `poetry.lock`.
- pip and venv projects with requirements files and `.venv` or `venv`.
- pip-tools projects with `requirements.in`, `requirements-dev.in`, and compiled requirements files.
- Django, FastAPI, and Flask projects through safe file and dependency signals.
- Python monorepos with multiple `pyproject.toml` files, uv workspaces, and `apps/*`, `packages/*`, or `services/*` roots.
- Python projects that also use Docker Compose, Postgres, Redis, and env files through the existing providers.
- Dev Containers are detection-only through `.devcontainer/devcontainer.json` or `.devcontainer.json`.

## Providers

- `python_runtime`: project detection, Python executable availability, expected version source, and version match.
- `python_environment`: `.venv` or `venv` detection, active environment checks, project match checks, and Git ignore checks.
- `python_package_manager`: uv, Poetry, pip, pip-tools, Conda/mamba, PDM, and Hatch detection; lockfile and dependency sync checks.
- `pyproject`: basic `pyproject.toml` parsing, `requires-python`, dependency counts, optional group counts, and tool config booleans.
- `python_quality`: Ruff, pytest, typecheck, coverage, tox, nox, and pre-commit detection plus consent-required command plans.
- `python_framework`: Django, FastAPI, and Flask detection plus a Django system-check command plan.
- `python_migrations`: Django migrations, Alembic, Flask-Migrate, and migration status command plans.
- `python_workspace`: multiple `pyproject.toml` files, uv workspaces, profile root validation, and Dev Container detection.

## Version Managers

Version expectations are read from `.devdoctor.yml`, `.python-version`, `pyproject.toml` `requires-python`, `runtime.txt`, `.tool-versions`, and `mise.toml`. DevDoctor never installs Python globally, installs pyenv/asdf/mise, or edits shell profiles.

## Virtual Environments

DevDoctor detects `.venv`, `venv`, active `VIRTUAL_ENV`, and Conda indicators. Creating a virtual environment is a dry-run plan and requires explicit consent:

```text
python -m venv .venv
uv venv .venv
```

DevDoctor prints activation guidance but does not activate shells automatically.

## Package Managers

Supported install or sync plans:

- uv: `uv sync --dev`
- Poetry: `poetry install`
- pip: `python -m pip install -r requirements.txt`
- pip-tools: `python -m pip install -r requirements.txt`
- Conda: `conda env create -f environment.yml`
- mamba: `mamba env create -f environment.yml`
- PDM: `pdm install`
- Hatch: `hatch env create`

All dependency installs require consent and are never run during `check`.

## Frameworks And Migrations

Django uses `manage.py`, dependency signals, and migration-directory detection. FastAPI uses dependency signals and simple ASGI entrypoint detection. Flask uses dependency signals, `FLASK_APP` key presence, and simple app-factory conventions.

Migration support is status-only by default. DevDoctor does not run mutating migrations, rollbacks, database resets, or Docker volume deletion automatically.

## Evidence Rules

Python providers emit structured evidence only. Dependency names are treated as repo metadata and are not uploaded by default; providers prefer counts and booleans. Env values, raw command output, DSNs, private tokens, and blocked evidence are rejected.

## Limitations

- `pyproject.toml` parsing is intentionally basic and focused on onboarding signals.
- Dependency installation status is best effort and avoids importing project code.
- Dev Containers are detection-only in this phase.
- Conda, mamba, PDM, and Hatch support remains conservative: DevDoctor suggests consent-required/manual plans but does not activate environments, install tools globally, or edit shell initialization files.
