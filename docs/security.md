# Security

## No Remote Execution

DevDoctor does not provide remote shell execution on developer machines. The SaaS can ingest sanitized results and coordinate future integrations, but it must not push commands to the CLI.

## Repo Config Trust Boundary

`.devdoctor.yml` is repo-defined input. Repo commands are untrusted until the developer reviews and approves them. Structured commands using `argv` arrays are preferred. Shell execution requires explicit `shell: true` and a script.

## Fix Risk Levels

- `read_only`: no local state change.
- `local_write_non_destructive`: writes only when the target does not already exist.
- `repo_command_requires_consent`: repo-defined command, consent required.
- `network_or_install_requires_consent`: network or dependency install, consent required.
- `service_start_requires_consent`: starts services, consent required.
- `global_machine_change_requires_consent`: changes machine-global state, consent required.
- `destructive_requires_typed_confirmation`: destructive action, typed confirmation required.
- `manual_only`: DevDoctor explains the step but does not execute it.
- `unsupported`: capability is not supported.

## Secret Handling

Env values, private tokens, raw command output, and blocked evidence are not uploadable by default. `secret_value` and `blocked` are never accepted by the API. In the hosted controlled beta, `raw_output`, `sensitive_key_name`, local machine metadata, and developer identifiers are rejected unless a future server-owned policy explicitly allows them after privacy review.

Phase 5 adds scoped beta auth. Project tokens use the `ddp_` prefix, are stored hashed, and can only access their own project with explicit scopes. CLI sessions use the `ddc_` prefix, are also stored hashed, and resolve to user memberships. Development auth is disabled unless `DEVDOCTOR_AUTH_MODE=development` is explicitly configured.

Security-relevant auth, token, and upload events are written to audit logs without full tokens, secret values, DSNs, env values, or raw output.

## Release Security

Release hardening is deferred but required before public distribution: signed binaries, checksums, SBOMs, provenance, and documented verification steps.
