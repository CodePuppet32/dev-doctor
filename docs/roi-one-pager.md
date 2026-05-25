# DevDoctor ROI One-Pager

## What It Improves

| Problem                                             | DevDoctor Signal                                                                                                                           |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| New developers lose time on repeat setup issues     | Local checks identify missing env files, wrong runtimes, package-manager drift, Docker/Postgres/Redis readiness, and Python project setup. |
| Platform teams answer the same questions repeatedly | Dashboard aggregates top recurring failures by project/check.                                                                              |
| CI setup issues appear late                         | GitHub Action runs `devdoctor ci validate` and `check --no-upload` inside the runner.                                                      |
| Teams need visibility but developers need privacy   | Upload is optional and sanitized; Slack digest is aggregate-only.                                                                          |

## Pilot Value

- Reduce onboarding time by making the first diagnostic command deterministic.
- Replace repeated Slack support threads with a shared top-failures view.
- Identify stack-specific setup gaps across Node, Python, Docker Compose,
  Postgres, Redis, Git, and env files.
- Give platform teams project-level visibility without developer ranking or
  machine surveillance.

Phase 10A does not claim public beta readiness. Paid design-partner ROI should
be discussed only after hosted smoke, Docker smoke, release verification,
retention/RLS proof, alert webhook proof, and support ownership are complete.

## Proof Points To Capture

| Signal                     | How To Measure                                              |
| -------------------------- | ----------------------------------------------------------- |
| Time to first useful error | Run local-only check in pilot repo.                         |
| Repeated failures          | Compare top failures across two weekly digests.             |
| Privacy acceptance         | Record payload/digest review approval.                      |
| CI usefulness              | Track whether PR check output reduces setup back-and-forth. |

## Not In Scope

Billing, enterprise SSO, remote execution, SaaS-supplied commands, auto-fix PRs,
and individual productivity analytics are intentionally outside the beta.
