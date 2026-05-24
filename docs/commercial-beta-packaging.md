# Commercial Beta Packaging

DevDoctor Phase 8 is aimed at design partners and early paid pilots without
adding billing code.

## Target Users

| Segment                    | Problem                                                                |
| -------------------------- | ---------------------------------------------------------------------- |
| Platform teams             | Repeated onboarding and local setup support across many repos.         |
| Engineering managers       | Need aggregate setup-health visibility without developer surveillance. |
| Developer experience leads | Need safe, local-first diagnostics that work before a SaaS login.      |

## Design Partner Package

| Included                               | Not Included                    |
| -------------------------------------- | ------------------------------- |
| Local-first CLI                        | Billing or Stripe               |
| Optional SaaS dashboard                | Enterprise SSO/SAML/SCIM        |
| GitHub Action runner-local checks      | SaaS-triggered GitHub execution |
| Aggregate Slack digest opt-in          | Slack remediation commands      |
| Pilot support and compatibility report | Automatic fix PRs               |
| Privacy/data handling review           | Individual developer ranking    |

## Pilot Scope

- 2 to 5 repositories
- Node/Python/Docker Compose/Postgres/Redis/env/Git focus
- local-only run first
- optional upload after token setup
- weekly feedback review
- one compatibility report per repo

## Pricing Placeholder

Pricing is intentionally not implemented. Use placeholder commercial language:
"design partner pilot" or "early paid pilot" with a scoped support agreement.

## Privacy Guarantees

- CLI works offline and without auth.
- Upload remains optional.
- `--no-upload` wins.
- SaaS never sends commands to developer machines or CI.
- Slack digest is aggregate-only.
- Tokens, DSNs, env values, raw evidence, machine IDs, and developer names are
  excluded from Slack.

## Success Criteria

| Metric             | Signal                                                     |
| ------------------ | ---------------------------------------------------------- |
| Onboarding time    | Fewer repeated setup questions.                            |
| Recurring failures | Top failures become visible and actionable.                |
| Privacy confidence | Pilot approves upload and digest posture.                  |
| CI usefulness      | Runner-local GitHub Action produces stable signal.         |
| Support load       | Platform team can answer setup issues from aggregate data. |

## Conversion Path

Move from pilot to paid only after release artifact signing/provenance, stronger
RLS/app-role enforcement, retention operations, and real pilot feedback have
been incorporated.
