# Telemetry

Telemetry is optional and data-minimized. The CLI is useful without login or network access.

## Sensitivity Classes

- `public_metadata`
- `repo_metadata`
- `local_machine_metadata`
- `developer_identifier`
- `sensitive_key_name`
- `secret_value`
- `raw_output`
- `blocked`

## Upload Rules

- `secret_value` is never uploaded.
- `blocked` is never uploaded.
- `raw_output` is blocked by default and should remain opt-in only.
- `sensitive_key_name` is configurable and disabled by default.
- Env values are never uploaded.
- Raw command output is never uploaded by default.
- DSN-like values and token-like values are rejected even when mislabeled.
- Home directory paths are redacted by the CLI before upload.

## Allowed Examples

```json
{ "key": "check_id", "value": "node.version", "sensitivity": "repo_metadata" }
{ "key": "node_major", "value": "20", "sensitivity": "local_machine_metadata" }
{ "key": "python_version_found", "value": "3.11.7", "sensitivity": "local_machine_metadata" }
{ "key": "dependency_count", "value": 42, "sensitivity": "repo_metadata" }
```

## Forbidden Examples

```json
{ "key": "DATABASE_URL", "value": "postgres://user:pass@host/db", "sensitivity": "secret_value" }
{ "key": "stdout", "value": "full command output", "sensitivity": "raw_output" }
{ "key": "dependency_name", "value": "private-internal-package", "sensitivity": "public_metadata" }
```

Python providers must upload counts and booleans instead of raw dependency lists. The API rejects `secret_value`, `blocked`, raw output by default, and evidence values that look like DSNs or private tokens even if they are mislabeled. See `docs/check-run-ingestion.md` for the upload contract.

Phase 5 keeps the same evidence boundary after auth. Project tokens and CLI sessions authorize upload, but they do not change what evidence is accepted. Audit logs record token prefixes and event metadata only, never full tokens or raw evidence.
