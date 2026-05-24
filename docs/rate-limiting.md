# Distributed Rate Limiting

Phase 8 adds a rate-limiter abstraction for API routes that need beta abuse
protection.

## Backends

| Backend | Use                                                           | Configuration                                                        |
| ------- | ------------------------------------------------------------- | -------------------------------------------------------------------- |
| Memory  | Local development and unit tests. Not shared across replicas. | Default in `NODE_ENV=test` and non-hosted local runs.                |
| Redis   | Hosted beta and production. Shared across API replicas.       | Set `REDIS_URL` and optionally `DEVDOCTOR_RATE_LIMIT_BACKEND=redis`. |

Production and hosted beta fail closed unless Redis is configured or
`DEVDOCTOR_ALLOW_IN_MEMORY_RATE_LIMIT=1` is set for an explicitly isolated
exception.

## Limited Surfaces

| Surface              | Bucket                                        | Key Material                                   |
| -------------------- | --------------------------------------------- | ---------------------------------------------- |
| Device start         | `auth-device-start`                           | request IP, hashed before storage              |
| Device poll          | `auth-device-poll`                            | device code hash, hashed again before storage  |
| Device approve       | `auth-device-approve`                         | actor id, hashed before storage                |
| Beta login           | `auth-beta-login` / `auth-beta-login-failure` | request/email tuple, hashed before storage     |
| Token auth failures  | `auth-token-failure`                          | request IP, hashed before storage              |
| Check-run upload     | `check-run-upload`                            | org/project/actor tuple, hashed before storage |
| Project token create | `project-token-create`                        | org/actor tuple, hashed before storage         |
| Slack digest send    | `slack-digest-send`                           | org/actor tuple, hashed before storage         |

Redis keys contain the bucket name and a SHA-256 digest. They do not contain
bearer tokens, project tokens, invite codes, env values, DSNs, raw evidence, or
plaintext device codes.

## Error Shape

Rate-limited requests return HTTP `429`, a `retry-after` header when practical,
and:

```json
{
  "error": {
    "code": "RATE_LIMITED",
    "message": "Too many requests. Try again shortly.",
    "requestId": "..."
  }
}
```

If the required Redis limiter is unavailable in hosted/production mode, the API
fails closed for that request with `RATE_LIMITER_UNAVAILABLE`.
