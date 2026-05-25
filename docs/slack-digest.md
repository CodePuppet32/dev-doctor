# Slack Digest

Phase 8 keeps the aggregate-only Slack digest generator and adds an opt-in send
path. It does not install a Slack App, add interactive commands, or expose
developer-level analytics.

## Privacy Posture

Digests may include:

- org/project name
- setup health summary
- top recurring failures
- new or worsening failures
- improving projects
- dashboard links
- privacy footer

Digests must not include:

- developer names
- machine IDs or hostnames
- raw evidence
- env values
- tokens
- DSNs
- individual rankings

## Preview

```bash
node scripts/preview-slack-digest.mjs
```

The API also exposes:

```text
GET /v1/orgs/{orgId}/slack/digest/preview
```

Authorized org readers can preview the same aggregate-only content.

## Opt-In Send

Sending is disabled by default. For a pilot org:

1. Create or choose a Slack incoming webhook outside DevDoctor.
2. Set `DEVDOCTOR_SLACK_DELIVERY_ENABLED=true`.
3. Set `DEVDOCTOR_SLACK_WEBHOOK_URL` in the API environment.
4. Send manually:

```text
POST /v1/orgs/{orgId}/slack/digest/send
```

Send requires admin/owner access, is rate-limited, and writes
`slack_digest.sent` audit logs without storing the webhook URL.

Digest preview and send gather data through org-scoped store queries. A project
ID from another org must not appear in the preview or send payload. Send
failures increment safe aggregate metrics and, when operational alerts are
enabled, emit a redacted `slack_digest_send_failure` alert.

Local tests can use:

```bash
DEVDOCTOR_SLACK_MOCK_SEND=true
```

## Unsubscribe / Opt-Out

Remove `DEVDOCTOR_SLACK_DELIVERY_ENABLED` or the incoming webhook URL from the
deployment environment, then restart the API. Delete the Slack webhook from
Slack if the pilot ends.

## Sample Digest

```text
DevDoctor setup digest
Pilot Team setup health: 82/100. 1/3 projects have recent failures.

Top recurring failures
- api: node.version (4) - Node version does not match project policy

Privacy: aggregate setup health only. No developer names, machine identifiers,
raw evidence, env values, tokens, or DSNs are included.
```
