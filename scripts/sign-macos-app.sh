#!/bin/bash
set -euo pipefail

APP_DISPLAY="Easy Complete"
REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
APP_PATH="${1:-${REPO_DIR}/build/${APP_DISPLAY}.app}"
SIGNING_IDENTITY="${APPLE_SIGNING_IDENTITY:-}"
ENTITLEMENTS="${APPLE_CODESIGN_ENTITLEMENTS:-}"

if [ -z "$SIGNING_IDENTITY" ]; then
  echo "error: APPLE_SIGNING_IDENTITY is required" >&2
  exit 1
fi

[ -d "$APP_PATH" ] || { echo "error: app not found: $APP_PATH" >&2; exit 1; }

base_codesign_args=(--force --timestamp --options runtime --sign "$SIGNING_IDENTITY")
codesign_args=("${base_codesign_args[@]}")
if [ -n "$ENTITLEMENTS" ]; then
  codesign_args+=(--entitlements "$ENTITLEMENTS")
fi

sign_if_exists() {
  local path="$1"
  [ -e "$path" ] || return 0
  codesign "${codesign_args[@]}" "$path"
}

sign_sparkle_framework() {
  local fw="$1"
  [ -d "$fw" ] || return 0
  # Sign Sparkle 2 components inside-out without --deep (Sparkle sandboxing/signing guide).
  local version_dir="$fw/Versions/B"
  if [ -e "$version_dir/XPCServices/Installer.xpc" ]; then
    codesign "${base_codesign_args[@]}" "$version_dir/XPCServices/Installer.xpc"
  fi
  if [ -e "$version_dir/XPCServices/Downloader.xpc" ]; then
    codesign "${base_codesign_args[@]}" --preserve-metadata=entitlements "$version_dir/XPCServices/Downloader.xpc"
  fi
  if [ -e "$version_dir/Autoupdate" ]; then
    codesign "${base_codesign_args[@]}" "$version_dir/Autoupdate"
  fi
  if [ -e "$version_dir/Updater.app" ]; then
    codesign "${base_codesign_args[@]}" "$version_dir/Updater.app"
  fi
  codesign "${base_codesign_args[@]}" "$fw"
}

sign_input_method() {
  local ime="$1"
  [ -d "$ime" ] || return 0
  sign_if_exists "$ime/Contents/MacOS/fig_input_method"
  codesign "${codesign_args[@]}" "$ime"
}

sign_sparkle_framework "$APP_PATH/Contents/Frameworks/Sparkle.framework"
sign_if_exists "$APP_PATH/Contents/MacOS/ec"
sign_if_exists "$APP_PATH/Contents/MacOS/ecterm"
sign_if_exists "$APP_PATH/Contents/MacOS/easy-complete"
sign_input_method "$APP_PATH/Contents/Helpers/EasyCompleteInputMethod.app"
codesign "${codesign_args[@]}" "$APP_PATH"

codesign --verify --deep --strict --verbose=2 "$APP_PATH"
