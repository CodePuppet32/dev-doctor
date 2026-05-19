# Consent And Execution Policy

DevDoctor never executes commands supplied by the SaaS. Local execution is controlled by command source, risk, consent mode, and command hash.

## Command Source

- `built_in`: shipped with the signed CLI.
- `repo_config`: read from `.devdoctor.yml`; untrusted until approved.
- `org_policy`: future signed org-defined policy.
- `plugin`: future sandboxed plugin source; manual-only today.

## Risk Classes

- `read_only`: no mutation.
- `local_write_non_destructive`: safe local write, for example creating `.env` from `.env.example` only when absent.
- `repo_command_requires_consent`: repo command execution.
- `network_or_install_requires_consent`: package installs or network activity.
- `service_start_requires_consent`: starting local services.
- `global_machine_change_requires_consent`: global machine mutation.
- `destructive_requires_typed_confirmation`: destructive or irreversible action.
- `manual_only`: user must perform manually.
- `unsupported`: no automated path.

## Consent Storage

Consent is stored locally and keyed by:

- repo identity
- command hash
- risk level
- command source

When command content changes, the command hash changes and consent must be requested again.

## Consent Modes

The Go CLI and TypeScript schema accept the same values:

- `not_required`: only honored for trusted non-repo read-only commands.
- `first_run`: prompt once per repo identity and command hash.
- `always`: prompt for every attempt.
- `typed`: require typed confirmation.
- `manual_only`: show a manual plan only.
- `every_run`: alias for `always`.
- `never`: block execution through DevDoctor.

Unknown consent modes are validation errors. Repo-defined commands from
`.devdoctor.yml` are untrusted and cannot become auto-approved through
`not_required`, omitted approval, or unknown values.

## Command Hashing

The hash covers argv, shell/script content, cwd, env map keys/values, timeout, network flag, source, risk, and consent mode. Prefer argv arrays over shell scripts. Shell scripts require explicit consent.

## Allowed And Blocked Examples

Allowed automatically:

```json
{ "argv": ["node", "--version"], "source": "built_in", "risk": "read_only" }
```

Requires first-run consent:

```json
{
  "argv": ["pnpm", "install"],
  "source": "repo_config",
  "risk": "network_or_install_requires_consent"
}
```

Python dependency sync commands are in the same class:

```json
{
  "argv": ["uv", "sync", "--dev"],
  "source": "built_in",
  "risk": "network_or_install_requires_consent"
}
```

Requires explicit consent every time:

```json
{
  "shell": true,
  "script": "./scripts/setup.sh",
  "source": "repo_config",
  "risk": "repo_command_requires_consent"
}
```

Python repo commands such as `uv run pytest`, `uv run ruff check .`, `uv run pyright`, and `python manage.py check` also require explicit consent. Virtualenv creation uses `local_write_non_destructive` only when the target does not already exist and still requires consent in setup/fix planning.

Requires typed confirmation:

```json
{
  "argv": ["rm", "-rf", "data"],
  "source": "built_in",
  "risk": "destructive_requires_typed_confirmation"
}
```

Blocked for automation today:

```json
{
  "argv": ["plugin-tool", "run"],
  "source": "plugin",
  "risk": "repo_command_requires_consent"
}
```

Manual-only Python actions include global Python installation, installing pyenv/asdf/mise, editing shell profiles, deleting or recreating `.venv`, migration rollbacks, database resets, and retrieving secrets.
