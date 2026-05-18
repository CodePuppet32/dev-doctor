# Pluggable Provider Architecture

## Design Goals

DevDoctor remains local-first and offline-capable. The CLI owns all local detection, checks, and fix planning. The SaaS receives sanitized results only and never sends executable commands to developer machines.

The MVP started with Node.js plus Docker Compose onboarding, but those technologies are built-in providers instead of core-engine boundaries. Python now uses the same provider lifecycle through `python_runtime`, `python_environment`, `python_package_manager`, `pyproject`, `python_quality`, `python_framework`, `python_migrations`, and `python_workspace`.

## Extension Points

Providers are grouped by type:

- `LanguageRuntimeProvider`: Node, Python, Go, Java, Ruby, PHP.
- `PackageManagerProvider`: npm, pnpm, yarn, pip, uv, Poetry, Go modules, Maven, Gradle, Bundler, Composer.
- `ToolVersionProvider`: mise, asdf, nvm, fnm, Volta, pyenv, rbenv, jenv, SDKMAN.
- `ServiceRuntimeProvider`: Docker Compose, Dev Containers, Podman, Colima, local process, cloud dev environments.
- `DatabaseProvider`: PostgreSQL, Redis, MySQL, MongoDB, SQLite, Elasticsearch/OpenSearch.
- `EnvironmentProvider`: `.env`, `.env.example`, direnv, Doppler, Infisical, 1Password, Vault.
- `RepoProvider`: Git, GitHub, GitLab, Bitbucket.
- `CIProvider`, `MigrationProvider`, and `TestProvider`.

## Provider Lifecycle

1. `Detect(ctx, workspace)` emits typed project facts with evidence sensitivity.
2. `Checks(ctx, config, facts)` contributes deterministic checks.
3. `Fixers(ctx, config, facts)` contributes dry-run-first remediation plans.
4. Capabilities and supported platforms are declared before execution.

Built-in providers are trusted because they ship with the signed CLI. Repo-defined commands remain untrusted and require consent.

## Check Lifecycle

Checks consume config plus detection facts and return structured `CheckResult` records:

- stable check ID
- provider metadata
- status and severity
- structured evidence
- sensitivity and upload-default flags for each evidence field

Checks should avoid raw command output. Prefer fields such as `node_version_found`, `package_manager_detected`, `compose_file_found`, `port_number`, and `required_key_missing_count`.

Python checks follow the same model. Prefer fields such as `python_version_found`, `python_version_expected`, `version_source`, `venv_exists`, `package_manager_detected`, `dependency_count`, `ruff_configured`, and `django_detected`. Do not upload dependency lists, env values, DSNs, private tokens, or raw command output.

## Fixer Lifecycle

Fixers generate `FixPlanItem` records before applying anything. Each plan carries:

- risk classification
- command preview using argv arrays when possible
- command source
- consent requirement
- whether automatic application is allowed

Only safe local non-destructive fixes, such as copying `.env.example` to `.env` when `.env` does not exist, may be applied without running repo commands.

Python fixers are dry-run-first. `.venv` creation, dependency sync, quality commands, framework checks, and migration status commands are represented as command previews and require consent. Global Python installation, shell profile edits, migration mutation, and virtualenv deletion are manual-only or deferred.

## Rule Pack Lifecycle

A rule pack bundles providers, checks, fixers, capabilities, supported platforms, and signature metadata. Current sources are:

- `builtin`
- `org_policy`
- `third_party`

Signature metadata is present now; verification is intentionally deferred until org-defined and third-party rule packs exist.

## Consent Model

Built-in read-only commands can run automatically. Repo-config commands require first-run approval at minimum. Shell commands require explicit consent. Destructive actions require typed confirmation. Plugin-sourced commands are manual-only until sandboxing exists.

Consent is keyed by repo identity, command hash, risk, and command source. If command content changes, previous consent no longer applies.

## Capability Model

Capabilities are permission-like declarations such as:

- `filesystem.read`
- `filesystem.write_local_non_destructive`
- `process.exec.read_only`
- `process.exec.repo_command`
- `process.exec.shell`
- `network.localhost`
- `docker.inspect`
- `docker.service_start`
- `package_manager.install`
- `database.connect_local`
- `secrets.read_key_names`
- `secrets.read_values_forbidden`
- `telemetry.upload`

Providers, checks, fixers, and rule packs all declare capabilities so future org policy can enable or disable behavior.

The Phase 4 upload payload preserves provider ID, provider type, rule-pack ID, and capability metadata on each persisted result so dashboard health can stay aligned with the provider architecture instead of inventing a second taxonomy.

## Evidence And Sensitivity

Evidence sensitivity classes are:

- `public_metadata`
- `repo_metadata`
- `local_machine_metadata`
- `developer_identifier`
- `sensitive_key_name`
- `secret_value`
- `raw_output`
- `blocked`

`secret_value` and `blocked` are never uploadable. `raw_output` is rejected by default. `sensitive_key_name` requires policy approval. Env values must never be collected.

## Trust Zones

Built-in providers are part of the signed CLI. Org-defined rule packs are future policy-controlled content and must be signed before they can affect execution. Third-party plugins are future work and must run in a sandbox before they can contribute executable behavior.

## Future Sandboxing Strategy

The current code exposes `plugin.sandbox_required` but does not execute third-party plugins. Future plugin execution should use a constrained runtime, explicit capability grants, signed manifests, deterministic output schemas, no ambient filesystem access, and no direct shell execution.
