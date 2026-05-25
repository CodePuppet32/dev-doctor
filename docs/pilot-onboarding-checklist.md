# Pilot Onboarding Checklist

1. Download the CLI release archive for the developer OS/arch.
2. Verify the archive checksum against `checksums.txt`.
3. Verify GitHub artifact attestation when using a workflow-built release candidate.
4. Install without shell profile mutation unless the developer explicitly opts in.
5. Run `devdoctor version --json`.
6. Run `devdoctor doctor`.
7. Run `devdoctor init`.
8. Review `.devdoctor.yml`; repo-defined commands require consent.
9. Run `devdoctor check --json --no-upload`.
10. Confirm privacy payload expectations with `docs/privacy-for-developers.md`.
11. Create a scoped project token in the dashboard.
12. Run the first optional upload with `devdoctor check --upload`.
13. Verify dashboard project health and top failures.
14. Revoke the test token.
15. Invite pilot dashboard users.
16. Add the GitHub Action PR check in no-upload mode.
17. Confirm support channel and `docs/pilot-support-sla.md`.
18. Collect feedback with `docs/beta-feedback-template.md`.
