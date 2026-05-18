# Python Provider Authoring

Python providers are normal DevDoctor providers. They implement the existing `Provider` interface and are registered in `providers.NewBuiltinRegistry()`. New support should extend the current provider family instead of adding a second Python subsystem.

## Add A Python Tool

1. Choose the existing provider boundary:
   - Runtime or version manager: `python_runtime`
   - Virtual environment: `python_environment`
   - Package manager or lockfile: `python_package_manager`
   - `pyproject.toml` metadata: `pyproject`
   - Lint, test, or typecheck tools: `python_quality`
   - Web frameworks: `python_framework`
   - Migration tools: `python_migrations`
   - Monorepo or profile roots: `python_workspace`
2. Add deterministic detection in the provider `Detect` method.
3. Add one stable check ID and register it in Go and TypeScript config validation.
4. Add evidence as small typed fields with sensitivity labels.
5. Add a dry-run fixer only when the remediation can be represented safely.

## Check Rules

Checks must work offline and avoid importing project code. Prefer filesystem signals, lockfiles, parsed config, and PATH checks. Do not capture raw command output. Do not upload dependency lists, env values, DSNs, tokens, or home-directory paths.

## Fixer Rules

Fixers must produce a plan before applying anything. Prefer structured `argv` commands. Python install and sync commands use `network_or_install_requires_consent`. Test, lint, typecheck, and framework commands use `repo_command_requires_consent`. `.venv` creation uses `local_write_non_destructive` only when the environment does not already exist.

Manual-only actions include installing Python globally, installing pyenv/asdf/mise, editing shell profiles, retrieving secrets, deleting `.venv`, running database resets, and migration rollbacks.

## Evidence Rules

Use these defaults:

- Booleans and counts: `repo_metadata`
- Local executable availability and active environment state: `local_machine_metadata`
- Env key names: only when policy allows `sensitive_key_name`
- Env values, DSNs, tokens, raw output, and blocked data: never emit

Every evidence field must include sensitivity. Tests should include a canary secret to prove it is not leaked.

## Rule Packs

New Python checks and fixers must be referenced by one of:

- `devdoctor.python`
- `devdoctor.python.quality`
- `devdoctor.python.web`

If the new tool is large enough to justify a new rule pack, add the rule-pack manifest in `cli/internal/providers/rulepacks.go` and tests under `cli/internal/providers`.

## Testing Expectations

Use fixtures and fake PATH values. Do not require real Python package managers in unit tests. Cover detection, config validation, dry-run plans, consent risk, and evidence sensitivity.
