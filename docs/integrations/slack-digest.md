# Slack Digest

Last reviewed: 2026-05-24  
Status: controlled beta integration

Slack digest is an opt-in, aggregate-only summary of DevDoctor setup health. It
does not install a Slack App, add interactive commands, or expose individual
developer analytics.

## Who This Page Is For

Admins and operators evaluating Slack updates for a design partner or hosted
beta org.

## Prerequisites

- Hosted or local API with org/project data.
- Admin or owner access for send.
- Optional Slack incoming webhook created outside DevDoctor.

## Privacy Posture

Allowed:

- org/project names;
- setup health summary;
- top recurring failures;
- new/worsening or improving project summaries;
- dashboard links;
- privacy footer.

Not allowed:

- developer names;
- machine IDs;
- raw evidence;
- env values;
- DSNs;
- tokens;
- individual rankings.

## Preview

```http
GET /v1/orgs/{orgId}/slack/digest/preview
Authorization: Bearer <admin-or-reader-token>
```

Preview requires org read access and does not deliver to Slack.

## Enable Send

Set API environment:

```bash
DEVDOCTOR_SLACK_DELIVERY_ENABLED=true
DEVDOCTOR_SLACK_WEBHOOK_URL=https://hooks.slack.example/services/placeholder
```

For local/test mock delivery:

```bash
DEVDOCTOR_SLACK_MOCK_SEND=true
```

Send:

```http
POST /v1/orgs/{orgId}/slack/digest/send
Authorization: Bearer <admin-or-owner-token>
```

Send is admin/owner gated, rate-limited, audited, and disabled by default.

## Disable

Remove or unset:

```bash
DEVDOCTOR_SLACK_DELIVERY_ENABLED
DEVDOCTOR_SLACK_WEBHOOK_URL
DEVDOCTOR_SLACK_MOCK_SEND
```

Then restart the API. Delete the incoming webhook in Slack when a pilot ends.

## Sample Digest

```text
DevDoctor setup digest
Pilot Team setup health: 82/100. 1/3 projects have recent failures.

Top recurring failures
- api: node.version (4) - Node version does not match project policy

New or worsening failures
- payments-api: 64/100 warning

Privacy: aggregate setup health only. No developer names, machine identifiers,
raw evidence, env values, tokens, or DSNs are included.
```

## Troubleshooting

| Symptom                            | Fix                                                                      |
| ---------------------------------- | ------------------------------------------------------------------------ |
| HTTP 409 `SLACK_DELIVERY_DISABLED` | Set delivery enabled and webhook URL, or mock mode.                      |
| HTTP 403                           | Use admin/owner session.                                                 |
| HTTP 429                           | Wait for rate-limit window.                                              |
| Slack webhook error                | Verify webhook URL and Slack-side status.                                |
| Sensitive content concern          | Stop send, use preview, and inspect generated blocks before re-enabling. |

## Related Pages

- [Dashboard Overview](../dashboard/overview.md)
- [Privacy And Security](../security/privacy.md)
- Existing Slack doc: [Slack Digest](../slack-digest.md)
