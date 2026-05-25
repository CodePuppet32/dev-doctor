# Design Partner Program

DevDoctor design partners are teams willing to run the local-first CLI on real
repositories and give structured feedback before public launch.

Phase 10A posture: design partner discovery and unpaid controlled pilots are
acceptable. Paid design-partner pilots require the go/no-go gate in
`docs/design-partner-go-no-go.md`; do not treat this as public launch or
self-serve beta.

| Area               | Current beta offer                                                                                    |
| ------------------ | ----------------------------------------------------------------------------------------------------- |
| Qualifying team    | 3-25 engineers with recurring setup/onboarding friction.                                              |
| Repository count   | 1-5 repositories for the first pilot.                                                                 |
| Duration           | 2-4 weeks.                                                                                            |
| Onboarding support | Live setup session, local-only first run, reviewed upload, dashboard walkthrough.                     |
| Support channel    | Shared email or private Slack/Teams channel.                                                          |
| Success metrics    | Fewer repeated setup support threads, useful top failures, fewer false positives, safe upload review. |
| Pricing            | Placeholder: manual design-partner fee or no-charge pilot by agreement.                               |
| Invoicing          | Manual invoice only; no Stripe or self-serve billing exists.                                          |
| Cancellation       | Partner can stop using the hosted dashboard and request token revocation/export/deletion review.      |

## Privacy And Security Expectations

| Boundary      | Commitment                                                                                         |
| ------------- | -------------------------------------------------------------------------------------------------- |
| Local first   | CLI works without login, network, or upload.                                                       |
| Upload        | Optional and reviewed after local-only run.                                                        |
| Execution     | SaaS never sends commands to local machines or CI runners.                                         |
| Slack         | Aggregate-only digest; no developer names, machine IDs, raw evidence, env values, DSNs, or tokens. |
| GitHub Action | Runner-local checks by default; optional upload through a project token secret.                    |
| Beta caveat   | Hosted beta is production-like, but still design-partner software with known limitations.          |
| Support       | Response windows and escalation path are defined in `docs/pilot-support-sla.md`.                   |

## Not Included

Stripe billing, self-serve signup, enterprise SSO/SAML/SCIM, automatic fix PRs,
GitHub App installation flow, Slack interactive bot, remote shell execution,
SaaS-supplied commands, plugin marketplace, Kubernetes support, and individual
developer ranking are not part of this program.

## Paid Pilot Gate

Before charging a design partner, complete:

- hosted beta smoke for the pilot environment;
- Docker stack smoke for the deployable image set;
- Postgres/RLS retention proof;
- production error sanitization tests;
- alert webhook test;
- release candidate checksum and attestation verification;
- named support owner and rollback owner.
