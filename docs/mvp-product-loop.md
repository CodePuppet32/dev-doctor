# DevDoctor MVP Product Loop

Phase 4 connects the existing local provider engine to a privacy-first dashboard:

1. A developer runs `devdoctor check`, `devdoctor setup`, or `devdoctor ci validate`.
2. DevDoctor runs local providers first and prints local results even when upload is disabled or fails.
3. If upload is explicitly enabled, the CLI builds a sanitized check-run payload.
4. The API authenticates the actor, validates org/project scope, rejects forbidden evidence, and persists the run.
5. Dashboard pages read persisted runs and show project health, stack tags, top failures, and recommendations.

## Local-first behavior

The CLI does not require the API. Upload is skipped unless one of these is true:

- `.devdoctor.yml` sets `reporting.upload_results: true`
- the user passes `--upload`
- `DEVDOCTOR_PROJECT_TOKEN` is configured for local/demo upload
- the CLI has a logged-in beta device-flow session and an org/project link

`--no-upload` always wins.

## Privacy guarantees

The upload payload never includes env values, DSNs, tokens, raw command output, blocked evidence, or unredacted home paths. Sensitive key names are excluded unless policy explicitly allows them. Upload failure is reported without blocking local checks.

## Demo flow

Use `docs/demo.md` to start Postgres/Redis, seed deterministic demo org/project IDs, run the CLI against `examples/`, and view dashboard health.

Phase 5 adds beta auth, hashed project tokens, real dashboard filters, audit logs, and an opt-in Postgres integration test lane while preserving local-first checks.
