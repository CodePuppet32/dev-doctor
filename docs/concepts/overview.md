# Core Concepts

Last reviewed: 2026-05-24  
Status: controlled beta

These concepts explain the boundaries behind the CLI, optional dashboard,
provider model, evidence classification, and fix planning.

## Who This Page Is For

Developers, admins, platform teams, and security reviewers who want the
principles behind the command and config references.

## Local-First

DevDoctor starts as a local CLI. A developer can run:

```bash
devdoctor check --no-upload
```

with no login, token, network, SaaS account, or dashboard.

## Upload Optional

Upload happens only when enabled by an explicit flag, config, project token, or
linked CLI session. `--no-upload` always wins.

## No Remote Execution

The SaaS dashboard stores sanitized results and serves aggregate team views. It
does not send shell commands to laptops or CI. GitHub Actions run the CLI inside
the runner; SaaS does not trigger that runner execution.

## `.devdoctor.yml` Trust Boundary

The repo config is treated as untrusted until the developer reviews it.
Repo-defined commands require consent. Structured `argv` commands are preferred
because they avoid accidental shell parsing.

## Evidence And Sensitivity

Every evidence field has a sensitivity class:

- `public_metadata`
- `repo_metadata`
- `local_machine_metadata`
- `developer_identifier`
- `sensitive_key_name`
- `secret_value`
- `raw_output`
- `blocked`

Hosted beta ingestion rejects `secret_value`, `blocked`, `raw_output`,
`sensitive_key_name`, local machine metadata, developer identifiers, DSN-like
strings, token-like strings, and suspicious secret values under strict server
policy.

## Fix Plans And Consent

Fix plans are classified by risk:

| Risk                                      | Behavior                                          |
| ----------------------------------------- | ------------------------------------------------- |
| `read_only`                               | No state change.                                  |
| `local_write_non_destructive`             | May write only safe local files.                  |
| `repo_command_requires_consent`           | Repo command; requires explicit consent.          |
| `network_or_install_requires_consent`     | Dependency install/network; requires consent.     |
| `service_start_requires_consent`          | Starts services; requires consent.                |
| `global_machine_change_requires_consent`  | Global machine mutation; consent-gated or manual. |
| `destructive_requires_typed_confirmation` | Destructive action; typed confirmation required.  |
| `manual_only`                             | DevDoctor explains the step but does not run it.  |
| `unsupported`                             | Not supported.                                    |

## Setup Health Score

The dashboard computes a 0-100 project health score from recent sanitized runs.
Critical/error failures weigh more heavily than warnings. No data is shown as
not enough data, not as healthy.

## Top Failures

Top failures aggregate failed/error check IDs by provider, category, severity,
and recommendation. They are designed for team-level setup insight, not
individual developer ranking.

## Stack Tags

Stack tags are inferred from sanitized check/provider metadata and allowed
evidence. They help teams filter setup issues by Node, Python, Docker,
Postgres, Redis, env files, Git, and similar domains.

## Tenant Isolation

API authorization is enforced server-side for every org/project route. Hosted
Postgres uses tenant context and RLS policies to complement application-layer
authorization. The runtime database URL must use a non-owner app role.

## Telemetry Policy

Server-owned telemetry policy is the final authority. Clients cannot opt into
uploading raw output or sensitive data by sending permissive policy in a
payload.

## Related Pages

- [Privacy And Security](../security/privacy.md)
- [`.devdoctor.yml` Reference](../config/devdoctor-yml.md)
- [Provider Reference](../providers/overview.md)
