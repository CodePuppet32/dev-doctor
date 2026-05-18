# ADR-023 CLI Device Login Flow

## Status

Accepted

## Context

The CLI must stay local-first, but beta users need a way to connect uploads to an org/project without pasting long-lived user tokens.

## Decision

Implement a service-owned beta device-code flow with `device/start`, `device/poll`, and local-dev `device/approve`. The CLI stores the returned `ddc_` session in a token-store abstraction with a strict-permission file fallback.

## Consequences

The CLI command shape is ready for future OAuth/OIDC replacement. Browser session UX and refresh-token rotation remain TODOs. Upload remains optional and local checks continue without login.
