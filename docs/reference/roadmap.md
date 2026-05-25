# Roadmap Reference

Last reviewed: 2026-05-24  
Status: controlled beta scope reference

Use the existing [Roadmap](../roadmap.md) for implementation phase history.
This page summarizes the current documentation-facing posture.

## Implemented For Controlled Beta

- Local CLI check/setup/fix flow.
- Provider architecture for Node, Python, Docker Compose, env files, Postgres,
  Redis, Git, and monorepo profiles.
- Optional sanitized upload.
- API ingestion, Postgres persistence, dashboard health/top failures/stack tags.
- Project tokens and beta device/browser auth.
- GitHub Action runner-local PR checks.
- Aggregate-only Slack digest preview/send.
- Hosted beta fail-closed checks, non-owner DB role guard, RLS tenant context,
  metrics, retention, and smoke scripts.
- Pilot/design-partner docs and report templates.

## Out Of Scope Unless Separately Approved

- Remote shell execution.
- SaaS-supplied commands.
- Billing code.
- Enterprise SSO/SAML/SCIM.
- Marketplace functionality.
- Automatic fix PRs.
- SaaS-triggered GitHub execution.
- Individual developer ranking or productivity analytics.

## Next Documentation Step

After real hosted and Docker smoke runs, update deployment docs with exact
environment-specific proof, dates, and any deviations found during pilot runs.
