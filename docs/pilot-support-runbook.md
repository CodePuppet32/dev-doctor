# Pilot Support Runbook

## Install And PATH

Ask for OS/arch, archive name, checksum output, install directory, and
`devdoctor version`. The installer prints PATH instructions but does not mutate
profiles.

## Auth And Tokens

- `devdoctor doctor` shows local auth/project-link state.
- 401 means missing/invalid token or session.
- 403 means token/session lacks the required org/project scope.
- Revoke and recreate project tokens rather than trying to recover plaintext.

## Upload Errors

- 400 may indicate rejected sensitivity classes, raw output, DSNs, tokens, or env-like values.
- 404 means org/project ID mismatch.
- `--no-upload` should be used to isolate local CLI behavior from API issues.

## Dashboard Empty States

Confirm the API is ready, migrations ran, seed data exists if using demo mode,
and at least one sanitized run was uploaded for the selected project.

## Common Environment Issues

- Docker not running.
- Node version outside repo policy.
- Python virtual environment missing.
- Package manager lockfile mismatch.
- Required env keys missing in `.env.example`.
- Postgres or Redis port unavailable.

## Privacy Concerns

Point pilots to `docs/privacy-for-developers.md` and the server rejection tests.
Do not ask for raw command output, env files, DSNs, or tokens in support tickets.
