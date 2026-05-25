# Pilot Support SLA

This SLA applies only to controlled design-partner pilots. It is not a public
production SLA.

| Area                      | Expectation                                                                 |
| ------------------------- | --------------------------------------------------------------------------- |
| Support channels          | Named email alias plus private Slack/Teams channel when agreed.             |
| Business hours            | Weekdays, partner-local working hours agreed in kickoff notes.              |
| Critical first response   | Same business day, target within 4 business hours.                          |
| Standard first response   | Next business day.                                                          |
| Privacy/security issue    | Same business day escalation to the pilot owner and security reviewer.      |
| False positive triage     | Capture repo stack, check ID, safe sanitized output, and expected behavior. |
| Data deletion/offboarding | Revoke tokens immediately; complete deletion review within 5 business days. |
| Pilot cadence             | Weekly review of aggregate top failures, false positives, and support load. |
| Office hours              | One scheduled onboarding session and one weekly design-partner session.     |

Critical issues are security/privacy concerns, hosted unavailability blocking
the pilot, token exposure, cross-tenant data exposure, destructive retention
behavior, or a CLI install/run issue affecting most pilot users.

Support tickets must not request raw env files, tokens, DSNs, command output
with secrets, or individual developer productivity data.
