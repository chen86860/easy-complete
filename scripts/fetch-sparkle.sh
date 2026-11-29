#!/bin/bash
set -euo pipefail

SPARKLE_VERSION="${SPARKLE_VERSION:-2.9.3}"
SPARKLE_DEFAULT_SHA256="74a07da821f92b79310009954c0e15f350173374a3abe39095b4fc5096916be6"
if [ -n "${SPARKLE_SHA256:-}" ]; then
  EXPECTED_SHA256="$SPARKLE_SHA256"
elif [ "$SPARKLE_VERSION" = "2.9.3" ]; then
  EXPECTED_SHA256="$SPARKLE_DEFAULT_SHA256"
else
  echo "error: SPARKLE_SHA256 must be set when overriding SPARKLE_VERSION (${SPARKLE_VERSION})" >&2
  exit 1
fi

REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SPARKLE_ROOT="${REPO_DIR}/build/sparkle/${SPARKLE_VERSION}"
SPARKLE_FRAMEWORK="${SPARKLE_ROOT}/Sparkle.framework"
ARCHIVE="${SPARKLE_ROOT}/Sparkle-${SPARKLE_VERSION}.tar.xz"
URL="https://github.com/sparkle-project/Sparkle/releases/download/${SPARKLE_VERSION}/Sparkle-${SPARKLE_VERSION}.tar.xz"

verify_sha256() {
  local file="$1"
  if command -v shasum >/dev/null 2>&1; then
    printf '%s  %s\n' "$EXPECTED_SHA256" "$file" | shasum -a 256 -c - >/dev/null
  elif command -v sha256sum >/dev/null 2>&1; then
    printf '%s  %s\n' "$EXPECTED_SHA256" "$file" | sha256sum -c - >/dev/null
  else
    echo "error: neither shasum nor sha256sum is available to verify $file" >&2
    return 1
  fi
}

mkdir -p "$SPARKLE_ROOT"

if [ ! -f "$ARCHIVE" ]; then
  TMP_ARCHIVE="$(mktemp "${SPARKLE_ROOT}/Sparkle-${SPARKLE_VERSION}.tar.xz.XXXXXX")"
  trap 'rm -f "$TMP_ARCHIVE"' EXIT
  curl -fsSL --retry 3 "$URL" -o "$TMP_ARCHIVE"
  verify_sha256 "$TMP_ARCHIVE"
  mv "$TMP_ARCHIVE" "$ARCHIVE"
  trap - EXIT
else
  verify_sha256 "$ARCHIVE"
fi

if [ ! -d "$SPARKLE_FRAMEWORK" ]; then
  tar -xf "$ARCHIVE" -C "$SPARKLE_ROOT" ./Sparkle.framework ./bin/generate_appcast ./bin/generate_keys ./bin/sign_update
fi

if [ ! -f "${SPARKLE_ROOT}/LICENSE" ]; then
  tar -xf "$ARCHIVE" -C "$SPARKLE_ROOT" ./LICENSE
fi

printf '%s\n' "$SPARKLE_FRAMEWORK"
