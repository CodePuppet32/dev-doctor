# Manual Invoicing And Contracting

DevDoctor does not have billing code or Stripe. Paid pilots use a manual
contracting and invoice process.

Do not invoice a paid design partner until `docs/design-partner-go-no-go.md`
has dated evidence for the pilot environment and release candidate.

## Flow

| Step        | Owner                      | Notes                                                                              |
| ----------- | -------------------------- | ---------------------------------------------------------------------------------- |
| Confirm fit | Founder/operator           | Confirm repo count, team size, duration, support channel, and beta caveats.        |
| Share docs  | Founder/operator           | Send security FAQ, privacy docs, data retention notes, and design-partner program. |
| Contract    | Founder/operator + partner | Use an MSA/order-form placeholder reviewed outside the product repo.               |
| Invoice     | Finance/operator           | Send manual invoice after written agreement.                                       |
| Provision   | Operator                   | Create org/project tokens, hosted beta access, and support channel.                |
| Offboard    | Operator                   | Revoke tokens, disable sessions, confirm retention/deletion request if applicable. |

## Internal Checklist Before Payment

| Check          | Required                                                                          |
| -------------- | --------------------------------------------------------------------------------- |
| Hosted DB role | Runtime uses non-owner `DATABASE_URL`; migrations use `DATABASE_URL_MIGRATE`.     |
| RLS proof      | Non-owner RLS test lane or hosted-like smoke has passed.                          |
| Smoke          | Hosted beta smoke passes for the pilot org/project.                               |
| Privacy        | Partner received local-first/upload/privacy boundaries.                           |
| Support        | Named support owner and response expectations are set.                            |
| SLA            | `docs/pilot-support-sla.md` shared and accepted.                                  |
| Limitations    | Artifact signing, hosted stack smoke, and public-launch gaps are stated honestly. |

Do not imply SOC 2, enterprise SSO, billing automation, guaranteed uptime, or
full public production readiness unless those programs exist.
