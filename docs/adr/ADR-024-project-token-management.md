# ADR-024 Project Token Management

## Status

Accepted

## Context

Project tokens are the safest beta path for local and CI upload, but storing plaintext tokens or allowing cross-project access would violate the trust model.

## Decision

Generate `ddp_` project tokens with secure randomness, show them once, store only hashes, and keep prefix/last-four metadata for management. Tokens have explicit scopes, expiry, revocation, last-used time, and optional creator user.

## Consequences

Leaked database rows do not contain usable tokens. Users must store created tokens securely. Rotation is handled by create-new/update-secret/revoke-old until a dedicated rotate endpoint is warranted.
