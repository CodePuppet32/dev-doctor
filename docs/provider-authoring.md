# Provider Authoring

Providers live under `cli/internal/providers/<provider_id>` and implement the core provider interface.

## Provider Interface

Required methods:

- `ID() string`
- `Name() string`
- `Version() string`
- `Type() ProviderType`
- `Detect(ctx, workspace) DetectionResult`
- `Checks(ctx, config, facts) []Check`
- `Fixers(ctx, config, facts) []Fixer`
- `Capabilities() []Capability`
- `SupportedPlatforms() []PlatformConstraint`

Provider IDs are stable API names. Use lowercase snake case, for example `python`, `devcontainers`, or `github_actions`.

## Check Interface

Checks must be deterministic and return structured evidence. Do not upload raw output or secrets. Prefer evidence keys that describe facts, for example:

- `python_version_found`
- `devcontainer_file_found`
- `package_manager_detected`
- `service_state`

Every evidence field must declare sensitivity.

## Fixer Interface

Fixers generate dry-run plans first. A plan must include risk and consent requirements. Use argv arrays for commands when possible. Shell scripts are allowed only when `shell=true` and require explicit consent.

Risk classes include:

- `read_only`
- `local_write_non_destructive`
- `repo_command_requires_consent`
- `network_or_install_requires_consent`
- `service_start_requires_consent`
- `global_machine_change_requires_consent`
- `destructive_requires_typed_confirmation`
- `manual_only`
- `unsupported`

## Evidence Rules

Never collect env values, private tokens, raw command output, or credentials. Env key names use `sensitive_key_name`. DSNs and credentials must not appear in evidence.

Use canary tests such as `devdoctor_canary_secret_DO_NOT_UPLOAD` when validating upload filters.

## Testing Expectations

A new provider should add tests for:

- detection facts
- check results and evidence sensitivity
- fixer plan risk and consent
- registry registration
- rule-pack manifest validation
- config-schema provider ID support, if the provider is user-configurable

## Example: Future Python Provider

1. Add `cli/internal/providers/python/provider.go`.
2. Detect `pyproject.toml`, `requirements.txt`, `.python-version`, `uv.lock`, and Poetry metadata.
3. Emit facts such as `python_version_expected`, `uv_lock_found`, and `poetry_found`.
4. Add checks such as `python.version` and `python.package_manager`.
5. Add fixers only as dry-run plans requiring consent for installs.
6. Register the provider in `providers.NewBuiltinRegistry()` only when it is ready to ship as built-in.

## Example: Future Dev Containers Provider

1. Add `cli/internal/providers/devcontainers/provider.go`.
2. Detect `.devcontainer/devcontainer.json`.
3. Do not start containers automatically.
4. Emit structured evidence about file presence and declared services only.
5. Any build/start plan requires explicit consent and service-start risk.
