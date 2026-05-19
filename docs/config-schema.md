# Config Schema

`.devdoctor.yml` is versioned repo-owned configuration. Version `1` is the initial contract.

## Example

See `packages/config-schema/src/examples/devdoctor.example.yml`.

## Command Format

Preferred:

```yaml
command:
  argv: ["pnpm", "install"]
risk: network_or_install_requires_consent
approval: first_run
```

Shell execution must be explicit:

```yaml
command:
  shell: true
  script: "legacy-check"
risk: repo_command_requires_consent
approval: every_run
```

Supported `approval` values are `not_required`, `first_run`, `always`,
`typed`, `manual_only`, `every_run`, and `never`. The Go CLI and TypeScript
schema reject unknown values. For repo-defined commands, omitted approval
defaults to `every_run`, and `not_required` is not treated as automatic
approval.

## Check Format

```yaml
checks:
  - id: node.version
    severity: error
```

Status and severity are separate. Status is runtime result. Severity is policy impact.

## Providers And Rule Packs

Version `1` supports provider and rule-pack selection:

```yaml
providers:
  enabled:
    - node
    - package_managers
    - docker_compose

rule_packs:
  - id: devdoctor.node
    version: "0.1.x"
    source: builtin
```

Unknown provider IDs and unknown check IDs are validation errors. Rule-pack references must include `id`, `version`, and `source`.

Profiles can narrow providers and checks for a monorepo root:

```yaml
profiles:
  api:
    root: apps/api
    providers:
      - node
      - package_managers
    checks:
      - id: node.version
        severity: error
```

Python projects can use the built-in Python provider set:

```yaml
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

rule_packs:
  - id: devdoctor.python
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
```

`devdoctor init --stack python` generates a valid Python starter config. Plain `devdoctor init` auto-detects Python-only repositories from `pyproject.toml`, lockfiles, requirements files, `.python-version`, `manage.py`, and related signals.

## Unknown Field Rules

- Unknown top-level fields are errors.
- Unknown top-level `x-*` fields are allowed for forward-compatible extensions.
- Unknown check IDs are errors.
- Unknown provider IDs are errors.
- Unknown Python provider IDs and Python check IDs are errors.
- Missing `version` is an error.

## Versioning Strategy

Version `1` is strict by default. Additive fields should use `x-*` until promoted into the stable schema. Breaking changes require a new schema version and CLI compatibility checks.
