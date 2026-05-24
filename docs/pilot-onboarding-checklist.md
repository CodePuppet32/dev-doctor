# Pilot Onboarding Checklist

1. Download the CLI release archive for the developer OS/arch.
2. Verify the archive checksum against `checksums.txt`.
3. Install without shell profile mutation unless the developer explicitly opts in.
4. Run `devdoctor version`.
5. Run `devdoctor doctor`.
6. Run `devdoctor init`.
7. Review `.devdoctor.yml`.
8. Run `devdoctor check --json --no-upload`.
9. Confirm privacy payload expectations with `docs/privacy-for-developers.md`.
10. Create a scoped project token in the dashboard.
11. Run the first optional upload with `devdoctor check --upload`.
12. Verify dashboard project health and top failures.
13. Revoke the test token.
14. Invite pilot dashboard users.
15. Add the GitHub Action PR check in no-upload mode.
16. Collect feedback with `docs/beta-feedback-template.md`.
