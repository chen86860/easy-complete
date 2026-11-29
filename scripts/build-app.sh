#!/bin/bash
set -euo pipefail

# ── Build & assemble Easy Complete.app ──────────────────────────────────────
#
# Builds the Rust binaries and TypeScript frontend, then assembles a complete
# `build/Easy Complete.app` bundle. Does NOT install to /Applications or touch
# any system state — that is install.sh's job. This script is the single source
# of truth for how the .app is put together, shared by install.sh and CI.
#
# Output: build/Easy Complete.app  (ad-hoc code-signed)

APP_NAME="easy-complete"          # binary / process name (no spaces)
APP_DISPLAY="Easy Complete"       # human-readable / bundle directory name
BUNDLE_ID="dev.emmmm.easy-complete"
APP_CATEGORY="public.app-category.productivity"   # Finder / Launchpad "Developer Tools"
COPYRIGHT="${COPYRIGHT:-© 2026 Easy Complete contributors}"
DEFAULT_SPARKLE_APPCAST_URL="https://github.com/chen86860/easy-complete/releases/latest/download/appcast.xml"
# Rolling feed that the release workflow refreshes on every tag, stable and beta alike.
# The app reads it instead of SUFeedURL when the user opts into beta updates.
DEFAULT_SPARKLE_BETA_APPCAST_URL="https://github.com/chen86860/easy-complete/releases/download/beta-feed/appcast.xml"
export MACOSX_DEPLOYMENT_TARGET="${MACOSX_DEPLOYMENT_TARGET:-13.0}"

REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
VERSION=$(cargo metadata --no-deps --format-version 1 | python3 -c "import sys,json; print(next(p['version'] for p in json.load(sys.stdin)['packages'] if p['name'] == 'fig_desktop'))" 2>/dev/null || echo "dev")
# CFBundleVersion is what Sparkle compares, so it must order prereleases correctly.
BUNDLE_VERSION=$("${REPO_DIR}/scripts/sparkle-version.sh" "$VERSION" 2>/dev/null || echo "$VERSION")

STAGING_BUNDLE="${REPO_DIR}/build/${APP_DISPLAY}.app"
MACOS_DIR="${STAGING_BUNDLE}/Contents/MacOS"
RESOURCES_DIR="${STAGING_BUNDLE}/Contents/Resources"
FRAMEWORKS_DIR="${STAGING_BUNDLE}/Contents/Frameworks"
SPARKLE_APPCAST_URL="${SPARKLE_APPCAST_URL:-$DEFAULT_SPARKLE_APPCAST_URL}"
SPARKLE_BETA_APPCAST_URL="${SPARKLE_BETA_APPCAST_URL:-$DEFAULT_SPARKLE_BETA_APPCAST_URL}"

GREEN='\033[0;32m'; NC='\033[0m'
info() { echo -e "${GREEN}==>${NC} $*"; }

cd "$REPO_DIR"

if [ "$(uname -s)" != "Darwin" ] || [ "$(uname -m)" != "arm64" ]; then
  echo "error: Easy Complete release bundles must be built on Apple Silicon macOS" >&2
  exit 1
fi

# ── 1. Build ──────────────────────────────────────────────────────────────────
# Distribution build profile (size/perf-optimized). Override with CARGO_PROFILE=release
# for a faster local iteration build. cargo writes `dist` output to target/dist/ and
# `release` to target/release/.
CARGO_PROFILE="${CARGO_PROFILE:-dist}"
# Honour CARGO_TARGET_DIR; some editors and CI runners redirect it, and reading from
# ./target would then bundle whatever stale binaries happen to sit there.
CARGO_OUT_DIR="${CARGO_TARGET_DIR:-target}"
if [ "$CARGO_PROFILE" = "dev" ]; then
  TARGET_DIR="${CARGO_OUT_DIR}/debug"
else
  TARGET_DIR="${CARGO_OUT_DIR}/${CARGO_PROFILE}"
fi

info "Building Rust binaries (profile: ${CARGO_PROFILE})..."
# POSTHOG_ENDPOINT and POSTHOG_API_KEY are baked in at compile time via option_env!().
# Set both before running this script to enable telemetry, e.g.:
#   POSTHOG_ENDPOINT=https://analytics.example.com/capture/ \
#   POSTHOG_API_KEY=phc_xxx \
#   ./scripts/build-app.sh
# Either being unset disables telemetry silently.
POSTHOG_ENDPOINT="${POSTHOG_ENDPOINT:-}" \
POSTHOG_API_KEY="${POSTHOG_API_KEY:-}" \
cargo build --locked --profile "$CARGO_PROFILE" -p fig_desktop -p figterm -p ec_cli -p fig_input_method

info "Building TypeScript frontend..."
pnpm turbo build --filter="./packages/*"

# ── 2. Assemble .app bundle ───────────────────────────────────────────────────
info "Assembling '${APP_DISPLAY}.app'..."
rm -rf "$STAGING_BUNDLE"
mkdir -p "$MACOS_DIR"
mkdir -p "${RESOURCES_DIR}/autocomplete"
mkdir -p "${RESOURCES_DIR}/dashboard"
mkdir -p "${RESOURCES_DIR}/themes"

# build/specs is build output, not committed: regenerate it from
# packages/autocomplete-specs on every build. Offline unless a spec references a
# remote icon that is not cached in the package yet.
info "Bundling completion specs..."
EC_SPEC_SKIP=1 node "${REPO_DIR}/scripts/sync-bundled-specs.mjs"

# The `ec` spec is generated from the clap definitions of the binary we just
# built, so it always matches the CLI being shipped.
info "Generating bundled 'ec' completion spec..."
EC_BINARY="${TARGET_DIR}/ec" node "${REPO_DIR}/scripts/generate-ec-spec.mjs"

# NUL-separated Mach-O files (thin or universal) under $1. Reads each file's magic bytes in one
# process: running `file` per file costs ~8s on the ~1,300 files the bundle holds, mostly specs.
macho_files() {
  # shellcheck disable=SC2016 # Perl code, expanded by perl rather than the shell.
  find "$1" -type f -print0 | xargs -0 perl -e '
    for my $f (@ARGV) {
      open(my $h, "<:raw", $f) or next;
      read($h, my $magic, 4) == 4 or next;
      print "$f\0" if $magic =~ /\A(?:\xcf\xfa\xed\xfe|\xce\xfa\xed\xfe|\xfe\xed\xfa\xcf|\xfe\xed\xfa\xce|\xca\xfe\xba\xbe)\z/;
    }'
}

info "Embedding Sparkle.framework..."
SPARKLE_FRAMEWORK="${SPARKLE_FRAMEWORK:-$("${REPO_DIR}/scripts/fetch-sparkle.sh")}"
[ -d "$SPARKLE_FRAMEWORK" ] || { echo "error: Sparkle framework not found: $SPARKLE_FRAMEWORK" >&2; exit 1; }

node "${REPO_DIR}/scripts/generate-third-party-notices.mjs" --check "${REPO_DIR}/THIRD_PARTY_NOTICES.txt"

mkdir -p "$FRAMEWORKS_DIR"
cp -R "$SPARKLE_FRAMEWORK" "$FRAMEWORKS_DIR/"

# Sparkle ships as a universal framework. The application is ARM64-only, so
# remove Intel slices before signing and packaging the bundle.
while IFS= read -r -d '' binary; do
  if [ "$(lipo -archs "$binary")" != "arm64" ]; then
    thinned="${binary}.arm64"
    lipo "$binary" -thin arm64 -output "$thinned"
    chmod "$(stat -f '%Lp' "$binary")" "$thinned"
    mv "$thinned" "$binary"
  fi
done < <(macho_files "${FRAMEWORKS_DIR}/Sparkle.framework")

SPARKLE_PUBLIC_KEY_ENTRY=""
if [ -n "${SPARKLE_PUBLIC_ED_KEY:-}" ]; then
  read -r -d '' SPARKLE_PUBLIC_KEY_ENTRY <<PLIST || true
    <key>SUPublicEDKey</key>
    <string>${SPARKLE_PUBLIC_ED_KEY}</string>
PLIST
fi

# InstallerLauncher XPC service requires Developer ID signing (a real TeamIdentifier).
# Ad-hoc builds must disable it or Sparkle reports "connecting to the installer" errors.
SPARKLE_INSTALLER_LAUNCHER="<false/>"
if [ -n "${SIGNING_IDENTITY:-}" ]; then
  SPARKLE_INSTALLER_LAUNCHER="<true/>"
fi

read -r -d '' SPARKLE_PLIST_ENTRIES <<PLIST || true
    <key>SUFeedURL</key>
    <string>${SPARKLE_APPCAST_URL}</string>
    <key>ECBetaFeedURL</key>
    <string>${SPARKLE_BETA_APPCAST_URL}</string>
    <key>SUEnableAutomaticChecks</key>
    <true/>
    <key>SUScheduledCheckInterval</key>
    <integer>86400</integer>
    <key>SUAllowsAutomaticUpdates</key>
    <false/>
${SPARKLE_PUBLIC_KEY_ENTRY}    <key>SUEnableInstallerLauncherService</key>
    ${SPARKLE_INSTALLER_LAUNCHER}
PLIST

cp "${TARGET_DIR}/${APP_NAME}" "$MACOS_DIR/"
cp "${TARGET_DIR}/ec"          "$MACOS_DIR/"
cp "${TARGET_DIR}/ecterm"      "$MACOS_DIR/"

cp -r packages/autocomplete-app/dist/* "${RESOURCES_DIR}/autocomplete/"
cp -r packages/dashboard-app/dist/*    "${RESOURCES_DIR}/dashboard/"
cp themes/*.json                       "${RESOURCES_DIR}/themes/"
cp -R build/specs                     "${RESOURCES_DIR}/specs"

LICENSES_DIR="${RESOURCES_DIR}/Licenses"
mkdir -p "$LICENSES_DIR"
cp LICENSE NOTICE THIRD_PARTY_NOTICES.txt "$LICENSES_DIR/"

"${REPO_DIR}/scripts/verify-license-bundle.sh" "$STAGING_BUNDLE"

# Input Method helper app
IM_APP="${STAGING_BUNDLE}/Contents/Helpers/EasyCompleteInputMethod.app"
mkdir -p "${IM_APP}/Contents/MacOS"
mkdir -p "${IM_APP}/Contents/Resources"
cp "${TARGET_DIR}/fig_input_method"   "${IM_APP}/Contents/MacOS/"
cp "crates/fig_input_method/Info.plist" "${IM_APP}/Contents/"
cp crates/fig_input_method/resources/*  "${IM_APP}/Contents/Resources/" 2>/dev/null || true

while IFS= read -r -d '' binary; do
  archs="$(lipo -archs "$binary")"
  if [ "$archs" != "arm64" ]; then
    echo "error: non-ARM64 binary in app bundle: $binary ($archs)" >&2
    exit 1
  fi
done < <(macho_files "$STAGING_BUNDLE")

cat > "${STAGING_BUNDLE}/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleIdentifier</key>
    <string>${BUNDLE_ID}</string>
    <key>CFBundleName</key>
    <string>${APP_DISPLAY}</string>
    <key>CFBundleDisplayName</key>
    <string>${APP_DISPLAY}</string>
    <key>CFBundleExecutable</key>
    <string>${APP_NAME}</string>
    <!-- Sparkle picks the appcast's xml:lang release notes from the languages the app
         declares; without zh-Hans here it shows English even on a Chinese system. -->
    <key>CFBundleDevelopmentRegion</key>
    <string>en</string>
    <key>CFBundleLocalizations</key>
    <array>
        <string>en</string>
        <string>zh-Hans</string>
    </array>
    <key>CFBundleVersion</key>
    <string>${BUNDLE_VERSION}</string>
    <key>CFBundleShortVersionString</key>
    <string>${VERSION}</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>LSApplicationCategoryType</key>
    <string>${APP_CATEGORY}</string>
    <key>LSMinimumSystemVersion</key>
    <string>${MACOSX_DEPLOYMENT_TARGET}</string>
    <key>NSHumanReadableCopyright</key>
    <string>${COPYRIGHT}</string>
    <key>NSHighResolutionCapable</key>
    <true/>
    <key>LSUIElement</key>
    <true/>
    <key>NSSupportsAutomaticGraphicsSwitching</key>
    <true/>
    <!--
      macOS Tahoe spawns an "AutoFill (Easy Complete)" helper that heuristically
      scans text fields for one-time codes. This app never marks fields as
      one-time-code, so the helper is pure overhead. Documented Apple key:
      https://developer.apple.com/documentation/bundleresources/information-property-list/nsautofillrequirestextcontenttypeforonetimecodeonmac
    -->
    <key>NSAutoFillRequiresTextContentTypeForOneTimeCodeOnMac</key>
    <true/>
    <key>CFBundleIconFile</key>
    <string>icon</string>
    <key>CFBundleURLTypes</key>
    <array>
        <dict>
            <key>CFBundleURLName</key>
            <string>${APP_DISPLAY} URL</string>
            <key>CFBundleURLSchemes</key>
            <array>
                <string>ec</string>
            </array>
        </dict>
    </array>
${SPARKLE_PLIST_ENTRIES}
</dict>
</plist>
PLIST

# Copy app icon to Resources
cp "${REPO_DIR}/crates/fig_desktop/icons/icon.icns" "${RESOURCES_DIR}/icon.icns"

# ── 3. Ad-hoc code sign ───────────────────────────────────────────────────────
# Release builds replace this with Developer ID signing in CI.
info "Ad-hoc code signing..."
codesign --force --deep --sign - "${FRAMEWORKS_DIR}/Sparkle.framework" 2>/dev/null || true
codesign --force --deep --sign - "${IM_APP}" 2>/dev/null || true
codesign --force --deep --sign - "${STAGING_BUNDLE}" 2>/dev/null || true

info "Built: ${STAGING_BUNDLE}"
