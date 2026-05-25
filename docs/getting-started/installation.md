# Installation

Last reviewed: 2026-05-24  
Status: controlled beta

Install DevDoctor as a local CLI. The installer or release archive should never
write shell profiles, store tokens, or require dashboard login.

## Who This Page Is For

Individual developers, CI maintainers, and pilot admins distributing the CLI.

## Prerequisites

- A supported OS/arch release archive or a source checkout.
- Shell access to the repository where DevDoctor will run.
- Optional: GitHub release checksums for archive verification.

## Install From A Release Archive

1. Download the archive for your OS and architecture.
2. Download `checksums.txt` from the same release.
3. Verify the archive checksum.
4. Put `devdoctor` or `devdoctor.exe` on your `PATH`.
5. Run `devdoctor version`.
6. Run `devdoctor doctor`.

Linux/macOS example:

```bash
sha256sum -c checksums.txt --ignore-missing
tar -xzf devdoctor_v0.1.0-beta_Linux_x86_64.tar.gz
install -m 0755 devdoctor ~/.local/bin/devdoctor
devdoctor version
```

Windows PowerShell example:

```powershell
Get-FileHash .\devdoctor_v0.1.0-beta_Windows_x86_64.zip -Algorithm SHA256
Expand-Archive .\devdoctor_v0.1.0-beta_Windows_x86_64.zip -DestinationPath .\devdoctor
$env:PATH = "$PWD\devdoctor;$env:PATH"
devdoctor.exe version
```

## Build From Source

Use this for local development of the repo, not for normal pilot installs:

```bash
pnpm install --frozen-lockfile
pnpm cli:build
./dist/devdoctor version
```

The Go toolchain is required to build the CLI from source.

## PowerShell Execution Policy

The DevDoctor CLI is a native binary, not a PowerShell script. If a wrapper
script is added by your organization and PowerShell blocks it, confirm the
script source with your admin before changing execution policy.

## macOS Quarantine

If macOS blocks an unsigned beta archive, verify the checksum first. Then remove
quarantine only for the verified binary:

```bash
xattr -d com.apple.quarantine ./devdoctor
```

## Linux Permissions

If the binary is not executable:

```bash
chmod +x ./devdoctor
```

## Uninstall

Delete the binary from your `PATH`. To clear local CLI auth state, run:

```bash
devdoctor logout
```

DevDoctor does not require dashboard state for local checks. If you used
project tokens, revoke them in the dashboard or via the project token API.

## Troubleshooting

| Symptom                             | Fix                                                                                |
| ----------------------------------- | ---------------------------------------------------------------------------------- |
| `devdoctor: command not found`      | Add the install directory to `PATH` or run the binary by absolute path.            |
| Checksum mismatch                   | Delete the archive and download it again from the expected release. Do not run it. |
| Windows cannot find `devdoctor.exe` | Confirm the extracted directory is on `PATH` for the current shell.                |
| macOS blocks execution              | Verify checksum, then remove quarantine from the binary only.                      |
| Linux permission denied             | Run `chmod +x ./devdoctor`.                                                        |

## Related Pages

- [Local Quickstart](quickstart-local.md)
- [CLI Command Reference](../cli/command-reference.md)
- [GitHub Action](../integrations/github-action.md)
