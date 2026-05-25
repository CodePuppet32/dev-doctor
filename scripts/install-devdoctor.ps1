param(
  [string]$BinaryPath = "",
  [string]$ArchivePath = "",
  [string]$ChecksumFile = "",
  [string]$InstallDir = "$env:LOCALAPPDATA\DevDoctor\bin"
)

$ErrorActionPreference = "Stop"

function Show-Usage {
  Write-Host "Usage:"
  Write-Host "  .\scripts\install-devdoctor.ps1 -BinaryPath .\dist\devdoctor.exe"
  Write-Host "  .\scripts\install-devdoctor.ps1 -ArchivePath .\dist\devdoctor_0.1.0_Windows_x86_64.zip -ChecksumFile .\dist\checksums.txt"
  Write-Host "Optional:"
  Write-Host "  -InstallDir $env:USERPROFILE\bin"
}

if ($ArchivePath) {
  if (!(Test-Path -LiteralPath $ArchivePath)) {
    throw "Archive not found: $ArchivePath"
  }
  if ($ChecksumFile) {
    $archiveName = Split-Path -Leaf $ArchivePath
    $expected = (Get-Content -LiteralPath $ChecksumFile | Where-Object { $_ -match [regex]::Escape($archiveName) } | Select-Object -First 1).Split(" ")[0]
    if (!$expected) {
      throw "Checksum entry not found for $archiveName"
    }
    $actual = (Get-FileHash -Algorithm SHA256 -LiteralPath $ArchivePath).Hash.ToLowerInvariant()
    if ($expected.ToLowerInvariant() -ne $actual) {
      throw "Checksum mismatch for $archiveName"
    }
  }
  $temp = Join-Path ([System.IO.Path]::GetTempPath()) "devdoctor-install-$([guid]::NewGuid())"
  New-Item -ItemType Directory -Path $temp | Out-Null
  Expand-Archive -LiteralPath $ArchivePath -DestinationPath $temp
  $BinaryPath = (Get-ChildItem -Path $temp -Recurse -Filter "devdoctor.exe" | Select-Object -First 1).FullName
}

if (!$BinaryPath) {
  Show-Usage
  exit 2
}
if (!(Test-Path -LiteralPath $BinaryPath)) {
  throw "Binary not found: $BinaryPath"
}

New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
Copy-Item -LiteralPath $BinaryPath -Destination (Join-Path $InstallDir "devdoctor.exe") -Force

Write-Host "Installed devdoctor to $InstallDir\devdoctor.exe"
if ($ArchivePath -and !$ChecksumFile) {
  Write-Host "Checksum note: rerun with -ChecksumFile .\checksums.txt to verify archive integrity before install."
}
Write-Host "Signing note: this beta installer does not verify OS code signing; use checksums and GitHub artifact attestation when available."
Write-Host "Add this directory to PATH if needed:"
Write-Host "  $InstallDir"
Write-Host "Verify with: devdoctor version; devdoctor --help"
