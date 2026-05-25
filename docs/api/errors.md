# API Errors

Production and hosted API responses use stable error envelopes:

```json
{
  "error": {
    "code": "INTERNAL_SERVER_ERROR",
    "message": "Internal server error.",
    "requestId": "req_..."
  }
}
```

Unhandled production errors do not include stack traces, Prisma internals, raw
validation payloads, tokens, DSNs, env values, or raw evidence. Development may
return a more specific message, but the same redaction rules still apply.

| Code                    | Meaning                                      |
| ----------------------- | -------------------------------------------- |
| `VALIDATION_ERROR`      | Request body, params, or query are invalid.  |
| `UNAUTHORIZED`          | Authentication is missing or invalid.        |
| `FORBIDDEN`             | Authenticated actor lacks access.            |
| `NOT_FOUND`             | Resource is missing or hidden by scope.      |
| `RATE_LIMITED`          | Request bucket exceeded its limit.           |
| `CONFLICT`              | Resource state blocks the operation.         |
| `UPLOAD_REJECTED`       | Upload body was too large or not accepted.   |
| `INTERNAL_SERVER_ERROR` | Unexpected server failure.                   |
| `SERVICE_UNAVAILABLE`   | Dependency unavailable or readiness failure. |

Some route-level beta codes remain more specific, such as
`FORBIDDEN_SENSITIVITY`, `PROJECT_NOT_FOUND`, `SLACK_DELIVERY_DISABLED`, and
`TOKEN_NOT_FOUND`. They must still use the same envelope and request ID.
