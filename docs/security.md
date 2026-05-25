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

## Tenant Isolation

Application-layer authorization remains mandatory for every org/project route.
Phase 8 installs PostgreSQL RLS policies for tenant-owned tables and tests them
through a non-owner database role. Phase 9 adds runtime tenant context and
rejects detectable owner/admin app database URLs in hosted/prod. Hosted
operators still need to run smoke verification against the real non-owner role
before treating RLS as production-proven.

## Rate Limiting

Hosted and production API deployments require Redis-backed rate limiting unless
an explicit isolated memory override is set. Rate-limit storage keys hash token,
actor, email, and device-code material before writing to memory or Redis.

## Slack Privacy

Slack digest delivery is opt-in and aggregate-only. It must not include
developer names, machine IDs, raw evidence, env values, tokens, DSNs, or
individual ranking. Sending is admin/owner gated, rate-limited, and audited.

## Release Security

Release artifacts have checksums, CI artifact smoke, and GitHub artifact
attestations for release-candidate workflow artifacts. Local dry-run artifacts
remain checksummed only; OS-native signing remains deferred.
