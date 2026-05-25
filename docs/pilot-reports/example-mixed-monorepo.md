# Example Pilot Report: Mixed Monorepo

Example only. This is an anonymized sample format, not a customer claim.

| Field            | Value                                          |
| ---------------- | ---------------------------------------------- |
| Repo type        | Mixed Node/Python monorepo                     |
| Stack            | pnpm workspace, Python service, Docker Compose |
| OS               | macOS laptop and Ubuntu runner                 |
| Package manager  | pnpm and uv                                    |
| Docker runtime   | Docker Compose v2                              |
| Initial run mode | local-only                                     |
| Upload mode      | upload after review                            |

| Finding                                          | Severity | Evidence class   | Action                                       |
| ------------------------------------------------ | -------- | ---------------- | -------------------------------------------- |
| Multiple package managers detected               | info     | enum metadata    | Document expected manager per workspace.     |
| Python service lacks venv                        | warning  | boolean metadata | Create service-local `.venv`.                |
| Compose file references missing env example keys | error    | count metadata   | Align `.env.example` with compose variables. |

| Area                  | Notes                                                                                            |
| --------------------- | ------------------------------------------------------------------------------------------------ |
| False positives       | Root-level Node policy does not apply to Python-only workspace.                                  |
| Missing checks        | Workspace-specific profile recommendations need polish.                                          |
| Confusing output      | Provider labels should show workspace path class without raw local path.                         |
| Privacy review result | No repo secrets, env values, DSNs, tokens, raw output, developer names, or machine IDs included. |
| Dashboard usefulness  | Stack summary helped separate Node, Python, and Compose findings.                                |
| Action items          | Improve monorepo profile documentation and workspace labels.                                     |
| Ready to continue?    | Continue, but keep upload reviewed until monorepo messaging improves.                            |
