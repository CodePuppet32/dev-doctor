# Privacy And Security

Last reviewed: 2026-05-24  
Status: controlled beta security posture

DevDoctor is designed around local-first checks, optional upload, strict
sensitivity classes, scoped hashed tokens, and server-side tenant isolation.

## Who This Page Is For

Security reviewers, pilot admins, operators, and developers deciding whether
DevDoctor can run in a repository.

## Prerequisites

- Understand the product loop in [Getting Started Overview](../getting-started/overview.md).
- Review `.devdoctor.yml` as repo-owned input.

## Guarantees

| Guarantee                 | Implementation Boundary                                                     |
| ------------------------- | --------------------------------------------------------------------------- |
| Local-first               | CLI checks work without login, token, network, or upload.                   |
| SaaS optional             | Dashboard is only needed for team upload and aggregate views.               |
| No remote execution       | SaaS has no command channel to laptops or CI runners.                       |
| No SaaS-supplied commands | Repo commands come from local config and remain consent-gated.              |
| Upload optional           | `--no-upload` always wins.                                                  |
| Env values never uploaded | Env provider checks key presence only; hosted API rejects secret values.    |
| DSNs never uploaded       | DSN-like evidence values are rejected even if mislabeled.                   |
| Tokens never uploaded     | Token-like evidence values are rejected; project tokens are hashed at rest. |
| Raw output rejected       | Hosted beta rejects `raw_output` evidence.                                  |
| Slack aggregate-only      | No developer names, machine IDs, raw evidence, env values, tokens, or DSNs. |

## Data Handling Table

| Data type              | Collected locally?        | Uploaded by default? | Can be uploaded?                    | Notes                                                                           |
| ---------------------- | ------------------------- | -------------------- | ----------------------------------- | ------------------------------------------------------------------------------- |
| check ID               | yes                       | yes                  | yes                                 | Required to explain results.                                                    |
| provider ID            | yes                       | yes                  | yes                                 | Used for dashboard filters and stack tags.                                      |
| status                 | yes                       | yes                  | yes                                 | `pass`, `fail`, `skip`, `error`, `not_applicable`.                              |
| severity               | yes                       | yes                  | yes                                 | `info`, `warning`, `error`, `critical`.                                         |
| branch                 | yes, when available       | yes                  | yes                                 | Git metadata for run context.                                                   |
| commit SHA             | yes, when available       | yes                  | yes                                 | Git metadata for run context.                                                   |
| OS/arch                | yes                       | yes                  | yes                                 | CLI/runtime context.                                                            |
| env key name           | yes                       | no                   | only if future server policy allows | Hosted beta rejects sensitive key names.                                        |
| env value              | no                        | no                   | no                                  | Values are not needed and are rejected.                                         |
| DSN                    | no                        | no                   | no                                  | DSN-like strings are rejected.                                                  |
| token                  | no                        | no                   | no                                  | Token-like strings are rejected.                                                |
| raw output             | no by default             | no                   | no in hosted beta                   | `raw_output` is rejected by strict server policy.                               |
| local machine metadata | yes for local explanation | no                   | no in hosted beta                   | Ports, local executable names, service states stay local in hosted beta upload. |
| developer identifier   | no by default             | no                   | no in hosted beta                   | Dashboard avoids individual surveillance.                                       |
| dependency names       | yes locally               | no by default        | controlled by upload policy         | Providers prefer counts/booleans where possible.                                |
| project path           | yes locally               | redacted             | redacted only                       | Upload uses redacted project root if present.                                   |
| stack tags             | derived                   | yes                  | yes                                 | Derived from safe provider/check metadata.                                      |
| fix plan risk          | yes                       | yes                  | yes                                 | Explains consent boundary.                                                      |
| audit events           | server-side               | yes, in SaaS DB      | yes                                 | Metadata avoids full tokens/secrets/evidence.                                   |

## Upload Policy

The CLI filters evidence before upload. The API also enforces a strict hosted
beta policy and rejects forbidden sensitivity classes or suspicious values.
Server policy is final.

Rejected by hosted beta ingestion:

- `secret_value`
- `blocked`
- `raw_output`
- `sensitive_key_name`
- `local_machine_metadata`
- `developer_identifier`
- DSN-like strings
- token-like strings
- secret-like key names with non-empty string values

## Tokens

Project tokens:

- use the `ddp_` prefix;
- are shown only once;
- are scoped to one org/project;
- carry explicit scopes;
- are stored as HMAC hashes;
- store prefix and last four characters for management;
- can be revoked.

CLI/browser sessions:

- use the `ddc_` prefix;
- are stored hashed server-side;
- are stored locally by the CLI in its auth store;
- can be cleared with `devdoctor logout`.

`TOKEN_HASH_SECRET` is required outside tests. Changing it invalidates existing
project tokens, CLI sessions, browser sessions, and device codes.

## Auth And Access

Roles:

- `owner`
- `admin`
- `maintainer`
- `developer`
- `viewer`

Authorization is enforced by API route handlers. Frontend filtering is not a
security boundary. Project tokens can upload/read only within their bound
org/project and scopes.

## Tenant Isolation

Hosted beta uses:

- application-layer org/project authorization;
- tenant-scoped Prisma transactions using `app.current_org_id`;
- Postgres RLS policies for tenant-owned tables;
- non-owner runtime `DATABASE_URL`;
- separate `DATABASE_URL_MIGRATE` for migration/admin release steps.

## Rate Limiting

Hosted/production API deployments require Redis-backed rate limiting unless an
explicit isolated memory override is set. Rate-limit keys hash token, actor,
email, and device-code material before writing to memory or Redis.

## Audit Logs

Audit logs include actions such as login/logout, beta login failures, project
token create/revoke/failure/upload use, check-run upload, forbidden access,
retention, and Slack digest send.

Audit metadata must not include:

- full tokens;
- env values;
- DSNs;
- raw evidence;
- raw command output;
- Slack webhook URLs.

## Retention

Retention is dry-run-first and audited. The script deletes old check-run and
check-result data only in execute mode with the confirmation phrase
`delete-old-check-runs`. Audit logs are retained by default.

## Admin Visibility

Admins can see:

- org/project metadata;
- project health;
- recent sanitized runs;
- top failures;
- stack tags;
- project token display metadata;
- audit logs, depending on role.

Admins cannot see through DevDoctor:

- env values;
- DSNs;
- full tokens after creation;
- raw command output;
- local machine IDs;
- individual developer rankings.

## Beta Limitations

- CLI local token storage is file-backed in this beta; OS keychain/DPAPI support
  is not implemented.
- Browser beta auth uses invite-code flow for controlled pilots.
- Hosted smoke and Docker stack smoke still need to run in the actual target
  environment before production claims are made.
- Enterprise SSO/SAML/SCIM, billing, marketplace, automatic fix PRs, and
  SaaS-triggered GitHub execution are out of scope.

## Related Pages

- [Core Concepts](../concepts/overview.md)
- [Deployment And Operations](../deployment/overview.md)
- Existing security doc: [Security](../security.md)
- Existing RLS doc: [RLS And Tenant Isolation](../rls-and-tenant-isolation.md)
