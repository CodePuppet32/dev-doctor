# Security FAQ For Pilots

| Question                                   | Answer                                                                                                                                                 |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Does DevDoctor run commands from the SaaS? | No. Checks run locally in the CLI or runner. The SaaS never sends commands to developer machines or CI.                                                |
| Does the CLI work offline?                 | Yes. Local checks work without login, network, or upload.                                                                                              |
| Is upload required?                        | No. Upload is optional, and `--no-upload` always wins.                                                                                                 |
| Are secrets uploaded?                      | The CLI and API reject env values, DSNs, tokens, raw output, blocked evidence, developer identifiers, and machine metadata by default.                 |
| What does a project token allow?           | It is scoped to one project and explicit scopes such as check-run upload or project reads. Tokens are stored hashed and can be revoked.                |
| What does Slack contain?                   | Aggregate setup-health only. No developer names, machine IDs, env values, DSNs, tokens, raw evidence, or individual rankings.                          |
| What does the GitHub Action do?            | It runs runner-local checks by default. Optional upload requires a project token secret configured by the repo owner.                                  |
| What is retained?                          | Check-run data follows the configured retention policy. Execute mode requires explicit confirmation and audit events.                                  |
| Is RLS enabled?                            | PostgreSQL RLS policies exist and the hosted beta should run app traffic through a non-owner role. App-level authorization remains required.           |
| What are the hosted caveats?               | This is a controlled beta. Paid pilots require hosted smoke, Docker smoke, RLS/retention proof, alert webhook test, and release verification evidence. |
| Are artifacts signed?                      | Not with OS-native signing yet. Verify checksums and GitHub artifact attestations for workflow-built release candidates.                               |
| Is there a support SLA?                    | Controlled pilots use the response windows in `docs/pilot-support-sla.md`; this is not a public production SLA.                                        |
