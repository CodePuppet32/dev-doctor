# Known Limitations

Last reviewed: 2026-05-24  
Status: controlled beta limitations

These limitations are intentionally documented so pilots and operators do not
mistake beta scaffolding for production commitments.

## CLI

- Go must be installed to build the CLI from source.
- CLI local session storage is file-backed in this beta; OS keychain/DPAPI
  storage is not implemented.
- `devdoctor sync` is a placeholder and does not upload.

## Providers

- Corepack has no dedicated check ID.
- Python `pyproject.toml` parsing is basic and onboarding-focused.
- Python dependency installed status is best effort.
- Dev Container support is detection-only.
- Postgres/Redis checks are TCP readiness checks, not authenticated health or
  migration validation.

## Dashboard And Auth

- Browser beta login uses invite-code flow for controlled pilots.
- No enterprise SSO/SAML/SCIM exists.
- Dashboard is focused on project/org setup health, not individual developer
  productivity.

## Operations

- Hosted beta smoke must be run against the actual environment before claiming
  hosted readiness.
- Docker stack smoke requires Docker availability.
- OS/package-manager signing beyond checksums and GitHub attestations remains a
  release decision.

## Product Scope Exclusions

DevDoctor does not include remote shell execution, SaaS-supplied commands,
automatic fix PRs, SaaS-triggered GitHub execution, billing code, marketplace
functionality, or individual developer ranking.

## Related Pages

- [Supported Stacks](supported-stacks.md)
- [Roadmap](roadmap.md)
