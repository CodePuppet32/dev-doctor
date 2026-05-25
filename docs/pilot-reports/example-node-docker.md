# Example Pilot Report: Node And Docker Compose

Example only. This is an anonymized sample format, not a customer claim.

| Field            | Value                                          |
| ---------------- | ---------------------------------------------- |
| Repo type        | Node API with Docker Compose services          |
| Stack            | Node 22, pnpm, Docker Compose, Postgres, Redis |
| OS               | Ubuntu GitHub runner and macOS laptop          |
| Package manager  | pnpm                                           |
| Docker runtime   | Docker Desktop / Compose v2                    |
| Initial run mode | local-only                                     |
| Upload mode      | upload after review                            |

| Finding                             | Severity | Evidence class         | Action                              |
| ----------------------------------- | -------- | ---------------------- | ----------------------------------- |
| Node version drift from repo policy | warning  | safe version string    | Update `.nvmrc` or local runtime.   |
| Compose service healthcheck missing | warning  | boolean/count metadata | Add healthcheck for API dependency. |
| Required env example incomplete     | error    | missing key count      | Add missing key to `.env.example`.  |

| Area                  | Notes                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------- |
| False positives       | Docker daemon unavailable was expected on one laptop.                                       |
| Missing checks        | No queue worker readiness check yet.                                                        |
| Confusing output      | Env-file recommendation should name the example file more directly.                         |
| Privacy review result | No secrets, env values, DSNs, tokens, raw output, developer names, or machine IDs included. |
| Dashboard usefulness  | Top failures grouped the setup issues correctly by project.                                 |
| Action items          | Add Docker daemon prerequisite note and worker readiness check.                             |
| Ready to continue?    | Yes, continue pilot with upload enabled for this repo.                                      |
