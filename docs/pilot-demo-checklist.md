# Pilot Demo Checklist

| Area          | Check                                                         | Status |
| ------------- | ------------------------------------------------------------- | ------ |
| CLI           | `devdoctor --help`                                            |        |
| CLI           | `devdoctor version` and `devdoctor --version`                 |        |
| CLI           | `devdoctor init --stack python`                               |        |
| CLI           | `devdoctor ci validate --json`                                |        |
| CLI           | `devdoctor check --json --no-upload`                          |        |
| Upload        | Optional upload requires explicit token/config                |        |
| Upload        | API rejects raw output, tokens, DSNs, env values              |        |
| Dashboard     | Project health renders                                        |        |
| Dashboard     | Top failures render                                           |        |
| Dashboard     | Token list does not show full token                           |        |
| Audit         | Upload/token/login events show request IDs                    |        |
| GitHub Action | Example uses runner-local CLI with upload disabled by default |        |
| Slack         | Preview/send stays aggregate-only                             |        |
| Retention     | Dry run prints counts and execute requires confirmation       |        |
| Release       | Checksum verification documented                              |        |
| Privacy       | No developer names or machine IDs shown                       |        |
