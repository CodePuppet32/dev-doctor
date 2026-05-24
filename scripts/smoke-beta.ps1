param(
  [string]$ApiUrl = "http://localhost:4000",
  [string]$WebUrl = "http://localhost:3000",
  [string]$DatabaseUrl = "postgresql://devdoctor:devdoctor@localhost:55432/devdoctor",
  [switch]$SkipServices
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$env:DATABASE_URL = $DatabaseUrl
$env:DEVDOCTOR_API_URL = $ApiUrl
$env:DEVDOCTOR_WEB_URL = $WebUrl
if (!$env:TOKEN_HASH_SECRET) {
  $env:TOKEN_HASH_SECRET = "devdoctor-local-smoke-token-hash-secret"
}

Set-Location $root
if (!$SkipServices) {
  pnpm db:test:up
  pnpm db:test:migrate
}

pnpm db:seed
pnpm cli:build

Write-Host "Built CLI and seeded beta data."
Write-Host "Start the API with DEVDOCTOR_AUTH_MODE=development if it is not running, then run:"
Write-Host "  scripts/smoke-beta.sh"
Write-Host "PowerShell setup is complete; the bash smoke script performs the cross-platform upload checks."
