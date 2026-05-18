# Python Onboarding Examples

## uv + FastAPI + Postgres

Signals:

- `pyproject.toml`
- `uv.lock`
- `.python-version`
- `app/main.py` with `FastAPI()`
- `docker-compose.yml` with Postgres
- `.env.example` with `DATABASE_URL`

Expected flow:

```bash
devdoctor init --stack python
devdoctor check --category python --json
devdoctor setup
```

Fix plans may include `uv venv .venv`, `uv sync --dev`, Docker Compose service start, and `.env.example` copy. Dependency sync and service start require consent.

## Poetry + Django + Redis

Signals:

- `pyproject.toml` with `[tool.poetry]`
- `poetry.lock`
- `manage.py`
- app `migrations/` directories
- Redis service config

Expected checks include `python.django.detected`, `python.django.manage_py.present`, `python.django.migrations.present`, and `redis.ready`. DevDoctor may plan `poetry install` and `python manage.py check`, but it does not run migrations automatically.

## pip + Flask

Signals:

- `requirements.txt`
- `.venv`
- `.flaskenv` or `.env` containing the `FLASK_APP` key
- `app.py` or `wsgi.py`

Expected plans use `python -m pip install -r requirements.txt` for dependency sync and avoid uploading `FLASK_APP` values.

## Python Monorepo

Signals:

- root `pyproject.toml`
- multiple `apps/*/pyproject.toml`, `packages/*/pyproject.toml`, or `services/*/pyproject.toml`
- optional `[tool.uv.workspace]`
- `.devdoctor.yml` profiles with `root`

Use profiles to scope checks:

```bash
devdoctor check --profile api --category python
```

Profile roots are validated by `python.profile.root.valid`.

## Python Dev Container Repo

Signals:

- `.devcontainer/devcontainer.json`
- Python project files

Dev Containers are detection-only in this phase. DevDoctor does not build, start, or exec into Dev Containers.
