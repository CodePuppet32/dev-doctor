#!/usr/bin/env sh
set -eu

PREFIX="${PREFIX:-/usr/local/bin}"
BINARY_PATH="${BINARY_PATH:-}"
ARCHIVE_PATH="${ARCHIVE_PATH:-}"
CHECKSUM_FILE="${CHECKSUM_FILE:-}"

usage() {
  cat <<'USAGE'
Usage:
  BINARY_PATH=./dist/devdoctor scripts/install-devdoctor.sh
  ARCHIVE_PATH=./dist/devdoctor_0.1.0_Linux_x86_64.tar.gz CHECKSUM_FILE=./dist/checksums.txt scripts/install-devdoctor.sh

Optional:
  PREFIX=$HOME/.local/bin
USAGE
}

verify_checksum() {
  if [ -z "$CHECKSUM_FILE" ]; then
    return 0
  fi
  checksum_path="$(cd "$(dirname "$CHECKSUM_FILE")" && pwd)/$(basename "$CHECKSUM_FILE")"
  if command -v sha256sum >/dev/null 2>&1; then
    (cd "$(dirname "$ARCHIVE_PATH")" && sha256sum -c "$checksum_path" --ignore-missing)
    return 0
  fi
  if command -v shasum >/dev/null 2>&1; then
    expected="$(grep "$(basename "$ARCHIVE_PATH")" "$checksum_path" | awk '{print $1}')"
    actual="$(shasum -a 256 "$ARCHIVE_PATH" | awk '{print $1}')"
    test "$expected" = "$actual"
    return 0
  fi
  echo "No sha256 verifier found; install sha256sum or shasum, or omit CHECKSUM_FILE." >&2
  exit 2
}

tmpdir=""
cleanup() {
  if [ -n "$tmpdir" ] && [ -d "$tmpdir" ]; then
    rm -rf "$tmpdir"
  fi
}
trap cleanup EXIT

if [ -n "$ARCHIVE_PATH" ]; then
  test -f "$ARCHIVE_PATH" || { echo "Archive not found: $ARCHIVE_PATH" >&2; exit 2; }
  verify_checksum
  tmpdir="$(mktemp -d)"
  case "$ARCHIVE_PATH" in
    *.zip) unzip -q "$ARCHIVE_PATH" -d "$tmpdir" ;;
    *.tar.gz|*.tgz) tar -xzf "$ARCHIVE_PATH" -C "$tmpdir" ;;
    *) echo "Unsupported archive format: $ARCHIVE_PATH" >&2; exit 2 ;;
  esac
  BINARY_PATH="$(find "$tmpdir" -type f -name devdoctor -perm -u+x | head -n 1)"
fi

if [ -z "$BINARY_PATH" ]; then
  usage
  exit 2
fi

test -f "$BINARY_PATH" || { echo "Binary not found: $BINARY_PATH" >&2; exit 2; }
mkdir -p "$PREFIX"
cp "$BINARY_PATH" "$PREFIX/devdoctor"
chmod 0755 "$PREFIX/devdoctor"

echo "Installed devdoctor to $PREFIX/devdoctor"
if [ -n "$ARCHIVE_PATH" ] && [ -z "$CHECKSUM_FILE" ]; then
  echo "Checksum note: rerun with CHECKSUM_FILE=./checksums.txt to verify archive integrity before install."
fi
echo "Signing note: this beta installer does not verify OS code signing; use checksums and GitHub artifact attestation when available."
echo "Verify with: devdoctor version && devdoctor --help"
case ":$PATH:" in
  *":$PREFIX:"*) ;;
  *) echo "PATH note: add $PREFIX to PATH if the devdoctor command is not found." ;;
esac
