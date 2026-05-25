# Glossary

Last reviewed: 2026-05-24  
Status: controlled beta reference

## Terms

| Term          | Meaning                                                                                      |
| ------------- | -------------------------------------------------------------------------------------------- |
| Check         | A local assertion about setup state, such as `node.version`.                                 |
| Provider      | A local module that detects facts and contributes checks/fix plans.                          |
| Evidence      | Structured context emitted by a check with a sensitivity class.                              |
| Sensitivity   | Classification that controls whether evidence can be uploaded.                               |
| Fix plan      | A proposed remediation with risk and command previews.                                       |
| Risk          | Fix classification such as `local_write_non_destructive` or `repo_command_requires_consent`. |
| Profile       | A named monorepo scope with root, provider, and check selections.                            |
| Project token | Scoped `ddp_` token for one org/project.                                                     |
| CLI session   | Local `ddc_` login session for a user.                                                       |
| Setup health  | Dashboard score from recent sanitized check runs.                                            |
| Top failure   | Recurring failed/error check grouped for team triage.                                        |
| RLS           | PostgreSQL row-level security for tenant-owned tables.                                       |
| Hosted beta   | Controlled deployment with fail-closed safety requirements.                                  |

## Related Pages

- [Core Concepts](../concepts/overview.md)
- [Provider Reference](../providers/overview.md)
