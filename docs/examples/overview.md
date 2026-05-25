# Examples

Last reviewed: 2026-05-24  
Status: controlled beta examples

The `examples/` directory contains runnable fixtures and configuration patterns
used by tests, documentation, and pilot validation.

## Who This Page Is For

Developers learning config shape and platform teams adapting patterns to real
repos.

## Available Examples

| Example                   | Path                            | Stack                                              |
| ------------------------- | ------------------------------- | -------------------------------------------------- |
| Node with Docker Compose  | `examples/node-docker-compose`  | Node, pnpm, Docker Compose, env files              |
| Python FastAPI with uv    | `examples/python-fastapi-uv`    | Python, uv, FastAPI, env files                     |
| Python Django with Poetry | `examples/python-django-poetry` | Python, Poetry, Django migrations                  |
| Python Flask with pip     | `examples/python-pip-flask`     | Python, pip, Flask                                 |
| Mixed monorepo            | `examples/mixed-monorepo`       | Node web app, Python API, profiles, Docker Compose |
| GitHub Actions            | `examples/github-actions`       | no-upload and upload-enabled workflows             |

## Run An Example Locally

```bash
cd examples/python-fastapi-uv
devdoctor ci validate
devdoctor check --json --no-upload
devdoctor fix --dry-run
```

## Adapt An Example

1. Copy the provider/check pattern, not placeholder IDs.
2. Replace project names and required env key names.
3. Remove providers that do not apply.
4. Keep upload disabled until the local JSON output is reviewed.
5. Never copy project tokens into `.devdoctor.yml`.

## Related Pages

- [`.devdoctor.yml` Reference](../config/devdoctor-yml.md)
- [Provider Reference](../providers/overview.md)
- [GitHub Action](../integrations/github-action.md)
