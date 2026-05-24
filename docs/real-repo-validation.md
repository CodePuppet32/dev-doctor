# Real Repo Validation

Use this flow for pilot repositories before enabling upload. It is designed to
avoid collecting secrets and to avoid repo mutation unless a human explicitly
chooses it.

## Local-Only First

1. Build or install the CLI.
2. Review whether the repo already has `.devdoctor.yml`.
3. If config is missing, run `devdoctor init` only after confirming that writing
   `.devdoctor.yml` is acceptable.
4. Run:

```bash
pnpm pilot:validate
```

The script runs `devdoctor ci validate --json` when config exists and always
runs `devdoctor check --json --no-upload`. It does not upload data.

## Optional Upload

Only after reviewing config and local output:

```bash
DEVDOCTOR_API_URL=https://api.example \
DEVDOCTOR_ORG_ID=... \
DEVDOCTOR_PROJECT_ID=... \
DEVDOCTOR_PROJECT_TOKEN=ddp_... \
pnpm pilot:validate -- --upload
```

`--no-upload` is always used before any explicit upload attempt.

## Feedback To Record

- repository stack
- OS and shell
- package manager
- Docker runtime, if any
- Node/Python version source
- false positives
- missing checks
- confusing output
- privacy concerns
- install friction
- dashboard usefulness after upload

Use `docs/templates/real-repo-compatibility-report.md` for the written report.

## Boundaries

Do not run automatic remote diagnostics. Do not upload secrets, raw output, env
values, DSNs, tokens, machine IDs, or developer identifiers. Do not mutate the
repo except for an explicitly approved `.devdoctor.yml`.
