# Pilot Triage

During pilot weeks, triage issues daily. The goal is to turn real setup-health
feedback into fixes without collecting secrets or expanding product scope.

## Labels

| Label               | Use                                                |
| ------------------- | -------------------------------------------------- |
| `pilot`             | Any issue from pilot validation.                   |
| `false-positive`    | DevDoctor reported a finding that should not fire. |
| `missing-check`     | A useful setup issue was not detected.             |
| `install`           | CLI install or packaging issue.                    |
| `auth`              | Login, session, invite, or token issue.            |
| `upload`            | Optional upload or ingestion issue.                |
| `dashboard`         | Dashboard usefulness or clarity issue.             |
| `privacy`           | Data minimization or sensitive data concern.       |
| `provider-node`     | Node/package-manager provider area.                |
| `provider-python`   | Python provider area.                              |
| `provider-docker`   | Docker Compose provider area.                      |
| `severity-critical` | Blocks pilot continuation or risks sensitive data. |
| `severity-high`     | Blocks one team/repo or weakens security posture.  |
| `design-partner`    | Paid or candidate design partner impact.           |

## Daily Process

| Step           | Decision                                                                                |
| -------------- | --------------------------------------------------------------------------------------- |
| Classify       | False positive, missing check, install/auth, privacy, dashboard, or docs.               |
| Severity       | Critical, high, normal, or later.                                                       |
| Privacy review | If upload/dashboard/Slack/GitHub Action related, confirm no sensitive data is attached. |
| Reproduce      | Reproduce locally with sanitized fixture or document why evidence is sufficient.        |
| Decide         | Blocker for pilot continuation or scheduled later.                                      |
| Update         | Link roadmap/review item when risk changes.                                             |
| Notify         | Send aggregate status to pilot team; do not include secrets or names.                   |

## Acceptance Criteria

| Area         | Required before closing                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Reproduction | Reproduced locally, covered by a sanitized fixture, or clearly understood from safe evidence.                             |
| Privacy      | Upload-related fixes have an explicit privacy review.                                                                     |
| Tests        | Regression test added for provider, API, dashboard, Slack, or workflow behavior.                                          |
| Docs         | User-visible behavior changes are reflected in docs or examples.                                                          |
| Scope        | Fix does not add remote execution, SaaS-supplied commands, auto-fix PRs, billing, marketplace, or surveillance analytics. |
