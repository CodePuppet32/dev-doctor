# CLI Distribution

The controlled beta distribution path is GitHub release archives produced by
GoReleaser. Publishing is disabled for dry runs until a release workflow is
approved.

## Supported OS And Architecture

- macOS amd64
- macOS arm64
- Linux amd64
- Linux arm64
- Windows amd64

Windows arm64 is not packaged yet.

## Release Dry Run

```bash
pnpm release:cli:dry-run
```

The dry run builds release archives, embeds version metadata with Go ldflags,
and writes `dist/checksums.txt`. Archives include `README.md` and this
distribution document.

## Verify Checksums

macOS/Linux:

```bash
cd dist
sha256sum -c checksums.txt
```

Windows PowerShell:

```powershell
Get-FileHash -Algorithm SHA256 .\dist\devdoctor_0.1.0_Windows_x86_64.zip
```

Compare the displayed hash to the matching line in `checksums.txt`.

## Install From GitHub Release Archive

Download the archive for your OS/arch plus `checksums.txt`, verify the checksum,
then install.

macOS:

```bash
ARCHIVE_PATH=./devdoctor_0.1.0_Darwin_arm64.tar.gz CHECKSUM_FILE=./checksums.txt scripts/install-devdoctor.sh
devdoctor version
devdoctor doctor
```

Linux:

```bash
ARCHIVE_PATH=./devdoctor_0.1.0_Linux_x86_64.tar.gz CHECKSUM_FILE=./checksums.txt PREFIX=$HOME/.local/bin scripts/install-devdoctor.sh
devdoctor --version
devdoctor doctor
```

Windows PowerShell:

```powershell
.\scripts\install-devdoctor.ps1 -ArchivePath .\devdoctor_0.1.0_Windows_x86_64.zip -ChecksumFile .\checksums.txt
devdoctor version
devdoctor doctor
```

## Install From Source

```bash
pnpm cli:build
BINARY_PATH=./dist/devdoctor PREFIX=$HOME/.local/bin scripts/install-devdoctor.sh
devdoctor --help
```

Windows source builds write `dist/devdoctor.exe`:

```powershell
pnpm cli:build
.\scripts\install-devdoctor.ps1 -BinaryPath .\dist\devdoctor.exe
devdoctor --version
```

## Upgrade

Download the newer archive, verify `checksums.txt`, and replace the installed
binary. There is no auto-update system in this beta.

## Uninstall

Delete the installed `devdoctor` binary. To remove local auth state, run
`devdoctor doctor` to find the auth store path, then delete that file if you no
longer need CLI login or project links.

## Signing And Provenance Roadmap

Checksums are the beta integrity mechanism. Code signing, provenance
attestations, Homebrew/Scoop packaging, and an npm wrapper are deferred until
after the controlled beta release candidate.
