# Phase 9 Release and Supply Chain Review

## Summary

The release system is good enough for internal demo and controlled pilots that can tolerate GitHub release archives, checksums, and high-touch verification. It is not yet public-release ready.

Phase 9 added a staged trust model: GoReleaser archives, checksums, release-candidate workflows, multi-OS smoke coverage, and GitHub artifact attestations. That is a meaningful improvement, but beta users still need clearer verification instructions and public distribution channels still need a stronger signing/package story.

## Findings

| ID         | Severity | Label                       | Finding                                                                                   | Evidence                                                                                  | Recommendation                                                                                                               |
| ---------- | -------- | --------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| REL-P9-001 | Medium   | Public beta blocker         | Artifact trust is staged, not public-distribution complete.                               | `.goreleaser.yml`, `.github/workflows/release-candidate.yml`, `docs/release-security.md`. | Define the public release trust model: checksums, GitHub attestations, OS/package signatures, and install-path verification. |
| REL-P9-002 | Medium   | Paid design partner blocker | Local release dry-run was not verified in this review because Go tooling was unavailable. | `go` was not on PATH; release dry-run workflow exists.                                    | Treat CI as source of truth, but require a green release-candidate workflow before pilots.                                   |
| REL-P9-003 | Medium   | Broader beta blocker        | GitHub Action verifies checksums but not attestation/provenance.                          | `actions/devdoctor-check/action.yml` downloads release archives and checks checksums.     | Add attestation verification guidance or action support before broader beta.                                                 |
| REL-P9-004 | Low      | Later improvement           | Homebrew, Scoop, and npm-wrapper plans remain documentation/planning surfaces.            | `docs/cli-distribution.md`, release docs.                                                 | Do not market public self-serve install until channels are implemented and tested.                                           |

## GoReleaser Config

Status: good pilot baseline.

Evidence:

- `.goreleaser.yml` builds Linux, macOS, and Windows CLI archives.
- Version, commit, date, and channel metadata are embedded.
- Archives include docs/README content.
- Checksums are generated.
- GitHub release publishing is disabled for dry-run/release-candidate use.

Gap:

- This review could not execute GoReleaser locally because Go tooling was unavailable.

## Release Candidate Workflows

Status: strong direction, needs current CI proof.

Evidence:

- `.github/workflows/release-candidate.yml` includes dry-run build, checksum verification, artifact attestation, Linux archive smoke, multi-OS CLI smoke, and Docker build coverage.

Recommendation:

- Require this workflow green before every paid pilot and archive the run URL in pilot readiness notes.

## Artifact Checksums

Status: present.

Evidence:

- GoReleaser checksum generation is configured.
- GitHub Action release download path verifies checksums.

Risk:

- Checksums verify integrity only if users trust the checksum source.

Recommendation:

- Include a short "how to verify this release" section in install docs.

## Signing, Attestation, and Provenance

Status: staged, not public-complete.

Evidence:

- Release workflow uses GitHub artifact attestations for checksum subjects.
- Docs are honest that the trust model is evolving.

Gaps:

- No OS-level code signing was verified.
- No package-manager signature path was verified.
- Installation docs do not make attestation verification routine.

Recommendation:

- Keep public release claims conservative until attestation verification is documented and distribution-channel-specific trust decisions are made.

## Install Scripts and CLI Distribution Docs

Status: acceptable for controlled pilots.

Evidence:

- Install docs and release security docs describe archive-based install and limitations.
- No auto-update path was found.

Risk:

- Pilot users may need handholding to choose the right archive and verify it.

Recommendation:

- For Phase 10, provide a single pilot install page with exact commands per OS and a checksum/provenance verification step.

## Multi-OS Smoke

Status: implemented in CI, not locally verified.

Evidence:

- Release-candidate workflow includes multi-OS smoke.

Recommendation:

- Treat CI as the source of truth and capture workflow links for each pilot release.

## Version Metadata

Status: good.

Evidence:

- GoReleaser ldflags embed version/commit/date/channel.
- CLI `--version` and self-check were implemented in earlier phases.

Recommendation:

- Include version output in pilot support templates.

## Homebrew, Scoop, and npm Wrapper Plans

Status: not ready for public self-serve.

Evidence:

- Docs discuss these as future distribution options.

Recommendation:

- Do not promise package-manager installs until each path has CI smoke, rollback, and signature guidance.

## Artifact Naming

Status: mostly acceptable.

Risk:

- Users may still confuse release archives across OS/architecture.

Recommendation:

- Keep artifact naming exact and mirror it in install docs.

## Rollback Docs

Status: acceptable for beta.

Evidence:

- Hosted deployment/rollback runbooks exist.
- Release docs discuss staged rollout and rollback.

Recommendation:

- Add a "rollback a bad CLI release" section before public beta.

## Can Beta Users Trust and Verify Artifacts?

Controlled pilots: yes, with manual support and checksum/GitHub workflow evidence.

Paid design partners: conditional, after release-candidate workflow proof is captured for the exact build.

Public beta: no. The project needs a finalized public trust model, easier verification, and distribution-channel-specific controls.
