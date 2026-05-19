# Check-run Ingestion

Check runs are uploaded to:

`POST /v1/orgs/:orgId/projects/:projectId/check-runs`

## Payload

Required fields include `runId`, `source`, `runType`, `projectSlug`, `configVersion`, `startedAt`, `completedAt`, and `results`.

Optional safe metadata includes:

- `profileName`
- provider metadata
- rule-pack metadata
- capabilities
- CLI version
- OS/arch
- safe branch and commit SHA
- duration
- stack/ecosystem metadata

Each result includes check ID, provider ID/type, rule pack ID, category, status, severity, message, safe evidence, and safe fix risk metadata.

## Idempotency

The API treats `(orgId, projectId, runId)` as the idempotency key. Duplicate uploads return the existing check run with `idempotent: true`.

## Server-owned Telemetry Policy

The upload payload must not declare or loosen telemetry policy. Any
client-supplied `orgPolicy` field is ignored by the API. In the controlled beta
there is no admin UI for loosening telemetry, so the server uses strict defaults:

- `allowRawOutput: false`
- `allowSensitiveKeyNames: false`
- `allowLocalMachineMetadata: false`
- `allowDeveloperIdentifier: false`

Project tokens authorize upload to one org/project. They do not authorize
changing telemetry policy.

## Evidence filtering

The API rejects:

- `secret_value`
- `blocked`
- `raw_output`
- `sensitive_key_name`
- `local_machine_metadata`
- `developer_identifier`
- DSN-like values
- token-like values
- secret-like key names with non-empty string values

The CLI filters uploadable evidence before sending. The API enforces the same boundary as the final gate.

## Auth mode

Phase 5 protects upload with scoped auth. `DEVDOCTOR_PROJECT_TOKEN` remains supported for CLI/CI upload, but tokens are now project-scoped, hashed at rest, revocable, and audited. Logged-in CLI sessions from the beta device flow can also upload when the user role allows it.

Project tokens must include `check_run:write` and must match the route org/project. They cannot manage members, billing, or other tokens.
