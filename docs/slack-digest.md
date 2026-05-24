# Slack Digest Preview

Phase 7B includes an aggregate-only Slack digest generator and preview script.
It does not install a Slack App or send real messages by default.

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

The worker module `apps/worker/src/queues/slack-digest-content.ts` generates
Slack-compatible block content from aggregate health inputs. Tests assert that
top failures and privacy footer are present and token-like/developer identifiers
are absent.

## Future Opt-In Send Path

A future Slack install should be opt-in per org, scoped to an approved channel,
rate-limited, auditable, and unsubscribe-friendly. It should reuse the same
aggregate digest generator rather than introducing developer-level analytics.

## Sample Digest

```text
DevDoctor setup digest
Pilot Team setup health: 82/100. 1/3 projects have recent failures.

Top recurring failures
- api: node.version (4) - Node version does not match project policy

Privacy: aggregate setup health only. No developer names, machine identifiers,
raw evidence, env values, tokens, or DSNs are included.
```
