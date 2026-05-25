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
distribution document plus `docs/release-security.md`.

Release workflows verify `checksums.txt` and unpack the Linux x86_64 archive to
run `devdoctor --help`, `devdoctor version`, `devdoctor --version`,
`devdoctor init --stack python`, `devdoctor ci validate --json`, and
`devdoctor check --json --no-upload`.

The release-candidate workflow also creates GitHub artifact attestations from
`dist/checksums.txt` on manual and tag-triggered runs.

Before a paid design-partner pilot, complete
`docs/release-candidate-checklist.md` for the exact build.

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

## Verify GitHub Artifact Attestation

For archives produced by the release-candidate workflow:

```bash
gh attestation verify ./devdoctor_0.1.0_Linux_x86_64.tar.gz -R OWNER/REPO
```

Attestation verification requires GitHub CLI network access. Local dry-run
artifacts are checksummed only.

If attestation verification is unavailable for the pilot archive, record that as
a release-trust limitation and do not present the archive as signed.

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

The installer never writes shell profiles or stores tokens. If the install
directory is not already on `PATH`, add it explicitly after reviewing the
printed path.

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

## Local-Only Quickstart

```bash
devdoctor init
devdoctor doctor
devdoctor check --json --no-upload
```

`--no-upload` always wins and requires no network, login, project token, or SaaS
dashboard.

## Team Upload Quickstart

Create a scoped project token in the dashboard, store it outside the repo, then
run:

```bash
DEVDOCTOR_API_URL=https://api.devdoctor.example \
DEVDOCTOR_ORG_ID=org_... \
DEVDOCTOR_PROJECT_ID=project_... \
DEVDOCTOR_PROJECT_TOKEN=ddp_... \
devdoctor check --upload
```

The CLI still runs locally. The upload path sends only sanitized check results
accepted by the server-owned telemetry policy.

## CI Install Example

```yaml
- uses: devdoctor/devdoctor/actions/devdoctor-check@v0.1.0-beta
  with:
    version: v0.1.0-beta
    upload: "false"
```

For upload-enabled CI, store `DEVDOCTOR_PROJECT_TOKEN` as a GitHub Actions
secret and pass org/project IDs through repository variables.

## Upgrade

Download the newer archive, verify `checksums.txt`, and replace the installed
binary. There is no auto-update system in this beta.

## Uninstall

Delete the installed `devdoctor` binary. To remove local auth state, run
`devdoctor doctor` to find the auth store path, then delete that file if you no
longer need CLI login or project links.

## Signing And Provenance Roadmap

Checksums remain required. GitHub artifact attestations are enabled for
release-candidate workflow artifacts; OS-native code signing, Homebrew/Scoop
packaging, and an npm wrapper remain deferred.
