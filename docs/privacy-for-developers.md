# Privacy For Developers

DevDoctor is local-first. The CLI can provide value without uploading anything.

## Collected When Upload Is Enabled

- Check IDs, status, severity, and category
- Provider IDs and versions
- Sanitized evidence marked uploadable by default
- Aggregate summary counts
- OS/arch and CLI version
- Project stack tags derived from sanitized metadata

## Never Collected

- Env values
- DSNs
- Tokens
- Private keys
- Raw command output
- Blocked evidence
- Unsanitized local paths
- Remote shell output

## Enabling Upload

Upload requires either `--upload`, config opt-in, or a configured token/session. `--no-upload` disables upload for a run.

## Admin Visibility

Admins see project-level and org-level aggregate health, top failures, filtered check runs, project token metadata, and audit logs. The dashboard does not default to named developer views.

## Tokens

Project tokens use the `ddp_` prefix and are stored as HMAC hashes. CLI session tokens use the `ddc_` prefix and are also stored hashed. Full token values are shown once and are never returned by list endpoints.

## Evidence Sensitivity

Evidence is classified before upload. The API rejects secret values, blocked evidence, DSN-like values, token-like values, and raw output unless policy explicitly allows a safe class.
