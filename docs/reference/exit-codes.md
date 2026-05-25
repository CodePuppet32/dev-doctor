# Exit Codes

Last reviewed: 2026-05-24  
Status: CLI reference

DevDoctor returns explicit exit codes so local scripts and CI can distinguish
setup failures from invalid config and upload failures.

## Exit Code Table

| Code | Name                   | Meaning                                                            |
| ---- | ---------------------- | ------------------------------------------------------------------ |
| `0`  | OK                     | Command completed.                                                 |
| `1`  | Required checks failed | Required checks failed or `--strict` treated warnings as failures. |
| `2`  | Internal error         | Runtime/internal error.                                            |
| `3`  | Invalid config         | `.devdoctor.yml` missing, invalid, or references unknown IDs.      |
| `4`  | Upload failed          | Explicit `--upload` failed.                                        |
| `5`  | Unsafe fix refused     | Reserved for unsafe fix refusal paths.                             |
| `6`  | Unsupported capability | Reserved for unsupported capability paths.                         |

## CI Usage

```bash
devdoctor ci validate --json
devdoctor check --json --no-upload
```

Treat exit `1` as a setup signal and exit `3` as a configuration defect that
should be fixed before interpreting check results.

## Related Pages

- [CLI Command Reference](../cli/command-reference.md)
- [Troubleshooting](../troubleshooting/overview.md)
