# Example Pilot Report: Python FastAPI

Example only. This is an anonymized sample format, not a customer claim.

| Field            | Value                               |
| ---------------- | ----------------------------------- |
| Repo type        | Python FastAPI service              |
| Stack            | Python 3.12, uv, FastAPI            |
| OS               | Windows 11 and Ubuntu GitHub runner |
| Package manager  | uv                                  |
| Docker runtime   | Not required for first validation   |
| Initial run mode | local-only                          |
| Upload mode      | upload after review                 |

| Finding                      | Severity | Evidence class   | Action                                               |
| ---------------------------- | -------- | ---------------- | ---------------------------------------------------- |
| Virtual environment missing  | warning  | boolean metadata | Create `.venv` with the documented package manager.  |
| Migration tool not detected  | info     | boolean metadata | Confirm whether migrations are intentionally absent. |
| Python version policy absent | warning  | safe metadata    | Add `.python-version` or config policy.              |

| Area                  | Notes                                                                                                     |
| --------------------- | --------------------------------------------------------------------------------------------------------- |
| False positives       | Migration warning is acceptable for a read-only API.                                                      |
| Missing checks        | Framework-specific dependency security is out of scope.                                                   |
| Confusing output      | Package-manager guidance should mention `uv sync`.                                                        |
| Privacy review result | No private package names, env values, DSNs, tokens, raw output, developer names, or machine IDs included. |
| Dashboard usefulness  | Health score made missing venv visible without exposing dependency names.                                 |
| Action items          | Add FastAPI-specific docs hint for uv users.                                                              |
| Ready to continue?    | Yes, continue local-only plus reviewed upload.                                                            |
