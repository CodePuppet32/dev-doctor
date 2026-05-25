# Pilot And Design Partner Guide

Last reviewed: 2026-05-24  
Status: customer-facing controlled beta guide

This guide explains how to run a DevDoctor pilot with real repositories while
preserving the local-first and privacy-first boundaries.

## Who This Page Is For

Design partners, pilot admins, platform teams, and DevDoctor support.

## Prerequisites

- 1-5 candidate repositories.
- Agreement on local-only first run.
- A named admin for project tokens and dashboard access.
- Support channel and feedback cadence.

## Week 1 Flow

1. Confirm pilot scope and privacy expectations.
2. Install CLI on one developer machine or CI runner.
3. Run `devdoctor init`.
4. Review `.devdoctor.yml`.
5. Run `devdoctor check --json --no-upload`.
6. Review local output for privacy and usefulness.
7. Create a scoped project token.
8. Run one optional upload.
9. Walk through dashboard health, top failures, stack tags, and run detail.
10. Decide whether to add no-upload GitHub Action PR checks.

## Success Looks Like

- Repeated setup blockers become visible as check IDs and top failures.
- Developers can run local checks without SaaS dependency.
- Upload review confirms no secrets, env values, DSNs, tokens, raw output,
  developer names, or machine IDs.
- Dashboard helps prioritize repo setup fixes without ranking individuals.
- False positives and missing checks are captured with source examples.

## What Data Is Collected

Use [Privacy And Security](../security/privacy.md#data-handling-table) for the
complete table. Pilot reports must be anonymized before sharing externally.

## Pilot Documents

| Document                                                       | Purpose                                                          |
| -------------------------------------------------------------- | ---------------------------------------------------------------- |
| [Pilot Readiness Form](../pilot-readiness-form.md)             | Confirm repo, admin, privacy, and support prerequisites.         |
| [Pilot Onboarding Checklist](../pilot-onboarding-checklist.md) | Step-by-step first run and upload review.                        |
| [Real Repo Validation](../real-repo-validation.md)             | Validate realistic repos without leaking details.                |
| [Pilot Report Template](../pilot-reports/template.md)          | Summarize findings safely.                                       |
| [Feedback Template](../beta-feedback-template.md)              | Capture UX, false positives, missing checks, and trust concerns. |
| [Support Runbook](../pilot-support-runbook.md)                 | Triage issues during the pilot.                                  |
| [Design Partner Program](../design-partner-program.md)         | Customer-facing program boundaries.                              |
| [Manual Invoicing](../manual-invoicing-and-contracting.md)     | Manual commercial process; no billing code exists.               |
| [Security FAQ](../security-faq-for-pilots.md)                  | Reviewer-facing privacy/security answers.                        |
| [ROI One-Pager](../roi-one-pager.md)                           | Business value summary.                                          |
| [Demo Script](../demo-script.md)                               | Guided demo narrative.                                           |

## Issue Triage

Use issue templates for:

- false positives;
- missing checks;
- privacy/security concerns;
- hosted beta or dashboard issues.

Do not paste secrets, env values, DSNs, tokens, raw output, developer names,
machine IDs, or private repo details into issues.

## Offboarding

1. Stop using upload and GitHub Action upload mode.
2. Revoke project tokens.
3. Clear local CLI sessions with `devdoctor logout`.
4. Disable Slack digest and delete Slack webhook if used.
5. Confirm retention/deletion request path with the operator.
6. Archive the pilot report after anonymization.

## Not Included

The pilot does not include billing code, self-serve marketplace, enterprise
SSO/SAML/SCIM, remote shell execution, SaaS-supplied commands, automatic fix
PRs, SaaS-triggered GitHub execution, or individual developer ranking.

## Related Pages

- [Getting Started Overview](../getting-started/overview.md)
- [Team Upload Quickstart](../getting-started/quickstart-team-upload.md)
- [Troubleshooting](../troubleshooting/overview.md)
