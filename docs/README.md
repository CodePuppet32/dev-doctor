# DevDoctor Documentation

Last reviewed: 2026-05-24  
Status: controlled beta documentation

DevDoctor is a local-first developer environment health tool with an optional
SaaS dashboard. These docs are for developers, platform teams, operators,
security reviewers, and design partners evaluating or running the controlled
beta.

## Start Here

| Goal                     | Read                                                                |
| ------------------------ | ------------------------------------------------------------------- |
| Understand the product   | [Getting Started Overview](getting-started/overview.md)             |
| Install the CLI          | [Installation](getting-started/installation.md)                     |
| Run without upload       | [Local Quickstart](getting-started/quickstart-local.md)             |
| Upload sanitized results | [Team Upload Quickstart](getting-started/quickstart-team-upload.md) |
| Add CI                   | [CI Quickstart](getting-started/quickstart-ci.md)                   |
| Configure a repo         | [`.devdoctor.yml` Reference](config/devdoctor-yml.md)               |
| Use the dashboard        | [Dashboard Overview](dashboard/overview.md)                         |
| Review security posture  | [Privacy And Security](security/privacy.md)                         |

## Recommended Paths

### Individual Developer

1. [Installation](getting-started/installation.md)
2. [Local Quickstart](getting-started/quickstart-local.md)
3. [CLI Command Reference](cli/command-reference.md)
4. [Fix Plans And Consent](concepts/overview.md#fix-plans-and-consent)
5. [Troubleshooting](troubleshooting/overview.md)

### Team Admin

1. [Team Upload Quickstart](getting-started/quickstart-team-upload.md)
2. [Project Tokens](dashboard/overview.md#project-tokens)
3. [Dashboard Overview](dashboard/overview.md)
4. [Privacy And Security](security/privacy.md)
5. [GitHub Action](integrations/github-action.md)

### Platform Or DevEx Team

1. [Providers](providers/overview.md)
2. [Configuration Reference](config/devdoctor-yml.md)
3. [Examples](examples/overview.md)
4. [Slack Digest](integrations/slack-digest.md)
5. [Pilot Program](pilot/overview.md)

### Security Reviewer

1. [Privacy And Security](security/privacy.md)
2. [Concepts](concepts/overview.md)
3. [API Overview](api/overview.md)
4. [Database Roles And RLS](deployment/overview.md#database-roles-and-rls)
5. [Audit Logs](dashboard/overview.md#audit-logs)

### Operator

1. [Deployment And Operations](deployment/overview.md)
2. [Environment Variables](reference/environment-variables.md)
3. [Migrations And Rollback](deployment/overview.md#migrations-and-rollback)
4. [Metrics And Alerts](deployment/overview.md#metrics-and-alerts)
5. [Retention](deployment/overview.md#retention)

## Documentation Map

### Getting Started

- [Overview](getting-started/overview.md)
- [Installation](getting-started/installation.md)
- [Local Quickstart](getting-started/quickstart-local.md)
- [Team Upload Quickstart](getting-started/quickstart-team-upload.md)
- [CI Quickstart](getting-started/quickstart-ci.md)

### CLI

- [Command Reference](cli/command-reference.md)
- [Exit Codes](reference/exit-codes.md)
- [Environment Variables](reference/environment-variables.md)

### Configuration

- [`.devdoctor.yml` Reference](config/devdoctor-yml.md)
- [Provider Reference](providers/overview.md)
- [Examples](examples/overview.md)

### Concepts

- [Core Concepts](concepts/overview.md)
- [Privacy And Security](security/privacy.md)
- [Known Limitations](reference/known-limitations.md)

### Dashboard

- [Dashboard Overview](dashboard/overview.md)
- Existing detailed docs: [Dashboard Filters](../docs/dashboard-filters.md),
  [Project Tokens](../docs/project-tokens.md), [Auth Model](../docs/auth.md)

### Integrations

- [GitHub Action](integrations/github-action.md)
- [Slack Digest](integrations/slack-digest.md)
- [API Client](integrations/api-client.md)

### Deployment And Operations

- [Deployment Overview](deployment/overview.md)
- Existing runbooks: [Hosted Beta Deployment](../docs/hosted-beta-deployment.md),
  [Docker Stack Smoke](../docs/docker-stack-smoke.md),
  [Migration Runbook](../docs/migration-runbook.md),
  [Rollback Runbook](../docs/rollback-runbook.md),
  [Operations](../docs/operations.md)

### API

- [API Overview](api/overview.md)
- Existing API docs: [Beta API Contract](../docs/api.md),
  [API Client](../docs/api-client.md)

### Troubleshooting

- [Troubleshooting Overview](troubleshooting/overview.md)

### Pilots And Design Partners

- [Pilot Overview](pilot/overview.md)
- Existing pilot docs: [Readiness Form](../docs/pilot-readiness-form.md),
  [Onboarding Checklist](../docs/pilot-onboarding-checklist.md),
  [Support Runbook](../docs/pilot-support-runbook.md),
  [Design Partner Program](../docs/design-partner-program.md)

### Reference

- [Environment Variables](reference/environment-variables.md)
- [Exit Codes](reference/exit-codes.md)
- [Supported Stacks](reference/supported-stacks.md)
- [Known Limitations](reference/known-limitations.md)
- [Glossary](reference/glossary.md)
- [Roadmap](reference/roadmap.md)

## Safety Defaults

> Privacy: Local checks work without login, token, network, or upload.
> `--no-upload` always wins. Uploads are sanitized and optional.

> Warning: Do not store secrets, project tokens, CLI session tokens, DSNs, or
> private credentials in `.devdoctor.yml`, examples, issue reports, pilot
> reports, or screenshots.
