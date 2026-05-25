# Commercial Beta Packaging

DevDoctor Phase 10A is aimed at closing paid design-partner blockers without
adding billing code. Discovery and controlled pilots can continue; paid pilots
start only after the go/no-go gate is complete.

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

Move from controlled pilot to paid only after hosted smoke, Docker smoke,
retention/RLS proof, production error sanitization, alert webhook proof,
release artifact verification, and support SLA ownership are complete.

## Phase 9 Update

Manual design-partner operations are now documented in:

- `docs/design-partner-program.md`
- `docs/manual-invoicing-and-contracting.md`
- `docs/security-faq-for-pilots.md`
- `docs/pilot-triage.md`
- `docs/pilot-reports/`

Current paid-design-partner posture: no-go until Phase 10A proof is attached in
`docs/design-partner-go-no-go.md`. Still not ready for public self-serve or
broad paid launch because billing, SSO, public signing/package channels, real
pilot evidence, and low-touch operations remain incomplete.
