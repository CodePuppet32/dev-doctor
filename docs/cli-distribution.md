# CLI Distribution

The beta CLI distribution path is GoReleaser dry-run first. Publishing is intentionally disabled until a release workflow is approved.

## Local Build

```bash
pnpm cli:build
dist/devdoctor version
dist/devdoctor --help
```

Windows builds write `dist/devdoctor.exe`.

## Release Dry Run

```bash
pnpm release:cli:dry-run
```

The dry run builds:

- macOS amd64
- macOS arm64
- Linux amd64
- Linux arm64
- Windows amd64

Artifacts are compressed archives with `checksums.txt`. Version, commit, build date, and release channel are embedded with Go ldflags.

## Install From Local Binary

macOS/Linux:

```bash
BINARY_PATH=./dist/devdoctor PREFIX=$HOME/.local/bin scripts/install-devdoctor.sh
devdoctor version
```

Windows PowerShell:

```powershell
.\scripts\install-devdoctor.ps1 -BinaryPath .\dist\devdoctor.exe
devdoctor version
```

## Install From Release Archive

macOS/Linux:

```bash
ARCHIVE_PATH=./dist/devdoctor_0.1.0_Linux_x86_64.tar.gz CHECKSUM_FILE=./dist/checksums.txt scripts/install-devdoctor.sh
```

Windows:

```powershell
.\scripts\install-devdoctor.ps1 -ArchivePath .\dist\devdoctor_0.1.0_Windows_x86_64.zip -ChecksumFile .\dist\checksums.txt
```

## Verify Checksums

```bash
cd dist
sha256sum -c checksums.txt
```

PowerShell:

```powershell
Get-FileHash -Algorithm SHA256 .\dist\devdoctor_0.1.0_Windows_x86_64.zip
```

## Upgrade And Uninstall

Upgrade by replacing the binary with a newer verified archive. Uninstall by deleting the installed `devdoctor` binary and, if desired, the local auth store shown by `devdoctor doctor`.

Future packaging paths: Homebrew formula, Scoop manifest, and npm wrapper. Auto-update is not included in this beta, and no unsigned silent update behavior is allowed.
