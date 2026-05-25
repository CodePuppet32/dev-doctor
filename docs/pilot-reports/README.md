# Pilot Reports

Pilot reports are anonymized records of real repository validation. Start with
local-only CLI checks, review the sanitized output, and upload only after the
pilot owner explicitly approves.

## Flow

1. Build or install the CLI.
2. Run `pnpm pilot:validate` from the pilot repository root.
3. Review CLI JSON for secrets, repo names, user names, machine identifiers,
   env values, DSNs, tokens, and raw output.
4. If approved, rerun with `pnpm pilot:validate -- --upload`.
5. Create a report with `pnpm pilot:report -- --repo-type=<type>`.
6. Replace repo/customer names with neutral labels before sharing.

Do not paste private dependency names, issue links, usernames, local paths,
tokens, DSNs, env values, raw logs, or raw command output into reports.

Example reports in this directory are illustrative examples, not customer
claims.
