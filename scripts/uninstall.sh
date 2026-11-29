#!/bin/bash
set -euo pipefail

# ── Easy Complete macOS uninstaller ────────────────────────────────────────

APP_NAME="easy-complete"
APP_DISPLAY="Easy Complete"
BUNDLE_ID="dev.emmmm.easy-complete"
IME_BUNDLE_ID="dev.emmmm.easy-complete.inputmethod"

APP_BUNDLE="/Applications/${APP_DISPLAY}.app"
LOCAL_BIN="${HOME}/.local/bin"
LAUNCH_AGENTS="${HOME}/Library/LaunchAgents"
PLIST_PATH="${LAUNCH_AGENTS}/${BUNDLE_ID}.plist"
INPUT_METHODS_DIR="${HOME}/Library/Input Methods"
IME_SYMLINK="${INPUT_METHODS_DIR}/EasyCompleteInputMethod.app"
APP_SUPPORT="${HOME}/Library/Application Support/${APP_NAME}"
# Logs and runtime sockets live in the per-user temp dir (fig_util::directories::{logs_dir,runtime_dir}).
# Use getconf rather than $TMPDIR so an unset or empty TMPDIR can never turn these into relative paths.
USER_TEMP_DIR="$(getconf DARWIN_USER_TEMP_DIR)"
USER_TEMP_DIR="${USER_TEMP_DIR%/}/"
LOGS_DIR="${USER_TEMP_DIR}eclog"
RUN_DIR="${USER_TEMP_DIR}ecrun"
# Identifiers the app and its WebViews store data under: the bundle id and the executable name
# (used by WebKit and tao), for this release and for those before the rename.
APP_IDS=("$BUNDLE_ID" "$APP_NAME" "dev.emmmm.autocomplete-v5" "autocomplete-v5")
HOMEBREW_CASK="chen86860/tap/easy-complete"

GREEN='\033[0;32m'; YELLOW='\033[0;33m'; RED='\033[0;31m'; NC='\033[0m'
info()  { echo -e "${GREEN}==>${NC} $*"; }
warn()  { echo -e "${YELLOW}==>${NC} $*"; }
error() { echo -e "${RED}==>${NC} $*" >&2; }

# ── Confirm ───────────────────────────────────────────────────────────────────
if [[ "${1:-}" != "--yes" ]]; then
  echo ""
  warn "This will completely remove ${APP_DISPLAY} and all its data."
  echo "  • /Applications/${APP_DISPLAY}.app"
  echo "  • ${IME_SYMLINK}"
  echo "  • ${PLIST_PATH}"
  echo "  • ${LOCAL_BIN}/ec  and  ecterm"
  echo "  • ${APP_SUPPORT}/"
  echo "  • ${LOGS_DIR}/"
  echo "  • Caches, WebKit and HTTP storage under ~/Library and the per-user cache and temp dirs"
  echo "  • The Homebrew cask, when installed with Homebrew"
  echo "  • Shell integration lines in ~/.zshrc / ~/.bashrc / ~/.config/fish/config.fish"
  echo ""
  read -r -p "Continue? [y/N] " confirm
  [[ "${confirm}" =~ ^[Yy]$ ]] || { echo "Aborted."; exit 0; }
fi

# ── 0. Telemetry (best-effort, respects `ec telemetry disable`) ───────────────
if command -v ec &>/dev/null; then
  ec telemetry track app_uninstalled 2>/dev/null || true
fi

# ── 1. Uninstall integrations via CLI (must run before binary is removed) ─────
info "Uninstalling input method integration..."
if command -v ec &>/dev/null; then
  ec integrations uninstall input-method 2>/dev/null || true
fi

info "Uninstalling shell integration..."
if command -v ec &>/dev/null; then
  ec integrations uninstall dotfiles 2>/dev/null || true
fi

# ── 2. Kill running processes ─────────────────────────────────────────────────
info "Stopping processes..."
if [[ -x "${APP_BUNDLE}/Contents/MacOS/${APP_NAME}" ]]; then
  "${APP_BUNDLE}/Contents/MacOS/${APP_NAME}" --unregister-login-item 2>/dev/null || true
fi
pkill -x "${APP_NAME}"       2>/dev/null || true
pkill -f "fig_input_method"  2>/dev/null || true
# Do not kill `ecterm`: this script often runs inside an ecterm PTY session, so
# killing it would terminate the current terminal mid-uninstall (matching fig_install).
sleep 0.5

# ── 3. Remove Easy Complete login item and LaunchAgent ───────────────────────
info "Removing login startup entries..."
launchctl bootout "gui/$(id -u)/${BUNDLE_ID}" 2>/dev/null || true
if [[ -f "$PLIST_PATH" ]]; then
  launchctl unload "$PLIST_PATH" 2>/dev/null || true
  rm -f "$PLIST_PATH"
fi

# ── 4. Remove IME symlink ──────────────────────────────────────────────────────
info "Removing Input Method..."
if [[ -L "$IME_SYMLINK" || -d "$IME_SYMLINK" ]]; then
  rm -rf "$IME_SYMLINK"
fi

# Remove ONLY our IME entry from HIToolbox prefs so it no longer appears in
# System Settings. We surgically strip our bundle ID from both the enabled and
# the selected input-source lists — NOT `defaults delete` on the whole array,
# which would wipe every keyboard layout and input method the user has.
info "Removing Input Method from HIToolbox..."
python3 - "$IME_BUNDLE_ID" <<'PY' 2>/dev/null || true
import subprocess, plistlib, sys
bundle_id = sys.argv[1]
domain = "com.apple.HIToolbox"
proc = subprocess.run(["defaults", "export", domain, "-"], capture_output=True)
if proc.returncode != 0:
    sys.exit(0)
data = plistlib.loads(proc.stdout)
changed = False
for key in ("AppleEnabledInputSources", "AppleSelectedInputSources"):
    sources = data.get(key)
    if not isinstance(sources, list):
        continue
    kept = [s for s in sources if s.get("Bundle ID") != bundle_id]
    if len(kept) != len(sources):
        data[key] = kept
        changed = True
if changed:
    subprocess.run(["defaults", "import", domain, "-"], input=plistlib.dumps(data))
PY

# ── 5. Remove app bundle ───────────────────────────────────────────────────────
# A Homebrew install goes through brew, so the cask record goes with the app and
# `brew upgrade` cannot bring it back.
for prefix in "${HOMEBREW_PREFIX:-}" /opt/homebrew /usr/local; do
  if [[ -n "$prefix" && -d "${prefix}/Caskroom/${APP_NAME}" && -x "${prefix}/bin/brew" ]]; then
    info "Uninstalling the Homebrew cask..."
    "${prefix}/bin/brew" uninstall --zap --cask "$HOMEBREW_CASK" || warn "brew uninstall failed; removing the app directly"
    break
  fi
done
info "Removing /Applications/${APP_DISPLAY}.app..."
rm -rf "$APP_BUNDLE"

# ── 6. Remove CLI symlinks ─────────────────────────────────────────────────────
info "Removing CLI symlinks..."
rm -f "${LOCAL_BIN}/ec"
rm -f "${LOCAL_BIN}/ecterm"
# Remove the retired chat binary left by older installations.
rm -f "${LOCAL_BIN}/ec-chat"

# ── 7. Fallback shell integration cleanup (in case ec was already removed) ────
# ec integrations uninstall dotfiles was already called in step 1.
# This fallback removes any remaining lines using targeted patterns only.
info "Verifying shell integration removal..."

strip_shell_integration_fallback() {
  local rc_file="$1"
  [[ -f "$rc_file" ]] || return 0

  # Only remove lines that are specifically part of the Easy Complete integration block:
  #   - The block comment headers
  #   - The source lines referencing our shell data directory
  local pattern='Easy Complete (pre|post) block|easy-complete/shell/(zshrc|zprofile|bashrc|bash_profile)\.(pre|post)\.(zsh|bash)'
  # Skip untouched files so we do not rewrite unrelated rc files or disturb permissions.
  grep -Eq "$pattern" "$rc_file" || return 0

  local tmp status=0
  tmp="$(mktemp)"
  grep -Ev "$pattern" "$rc_file" > "$tmp" || status=$?
  if [[ $status -gt 1 ]]; then
    rm -f "$tmp"
    return "$status"
  fi
  # Write in-place rather than `mv` so dotfiles symlinks (stow/chezmoi/etc.)
  # and original file permissions are preserved.
  if ! cat "$tmp" > "$rc_file"; then
    rm -f "$tmp"
    return 1
  fi
  rm -f "$tmp"
}

strip_shell_integration_fallback "${HOME}/.zshrc"
strip_shell_integration_fallback "${HOME}/.zprofile"
strip_shell_integration_fallback "${HOME}/.bashrc"
strip_shell_integration_fallback "${HOME}/.bash_profile"

# Fish shell — remove the dedicated fish integration conf files directly
rm -f "${HOME}/.config/fish/conf.d/00_fig_pre.fish"
rm -f "${HOME}/.config/fish/conf.d/99_fig_post.fish"

# ── 8. Remove application data ────────────────────────────────────────────────
info "Removing application data..."
rm -rf "$APP_SUPPORT"
[[ "$LOGS_DIR" == /*/eclog ]] && rm -rf "$LOGS_DIR"

# IPC sockets / temp dirs
[[ "$RUN_DIR" == /*/ecrun ]] && rm -rf "$RUN_DIR" 2>/dev/null || true
if [[ -n "${TMPDIR:-}" && "${TMPDIR}" == /* ]]; then
  rm -rf "${TMPDIR%/}/ecrun" 2>/dev/null || true
fi
rm -rf "/tmp/ecrun"      2>/dev/null || true

rm -rf "${HOME}/.local/share/${APP_NAME}"
rm -rf "${HOME}/Library/Saved Application State/${BUNDLE_ID}.savedState"

# Caches, WebKit data and HTTP storage of the app's WebViews
for id in "${APP_IDS[@]}"; do
  rm -rf "${HOME}/Library/Caches/${id}" \
    "${HOME}/Library/WebKit/${id}" \
    "${HOME}/Library/HTTPStorages/${id}" \
    "${HOME}/Library/HTTPStorages/${id}.binarycookies"
done

# The app's own dir and those of the WebKit processes it ran (com.apple.WebKit.<process>+<id>)
# in the per-user cache and temp dirs. Development builds run unbundled, so WebKit names them
# after the executable plus a hash (easy_complete-<hash>).
for key in DARWIN_USER_CACHE_DIR DARWIN_USER_TEMP_DIR; do
  dir="$(getconf "$key" 2>/dev/null || true)"
  [[ "$dir" == /* && -d "$dir" ]] || continue
  for path in "$dir"*; do
    name="${path##*/}"
    owner="$name"
    [[ "$name" == com.apple.WebKit.*+* ]] && owner="${name#*+}"
    case "$owner" in
      "$BUNDLE_ID" | "$APP_NAME" | dev.emmmm.autocomplete-v5 | autocomplete-v5 | easy_complete-*) rm -rf "$path" ;;
    esac
  done
done

# Preferences, under the current and earlier identifiers
for domain in "$BUNDLE_ID" "$IME_BUNDLE_ID" "$APP_NAME" dev.emmmm.autocomplete-v5 dev.emmmm.autocomplete-v5.inputmethod autocomplete-v5; do
  defaults delete "$domain" 2>/dev/null || true
  # `defaults delete` fails on a domain with no keys and leaves its empty plist behind
  rm -f "$HOME/Library/Preferences/$domain.plist"
done

# Accessibility grant — drop the now-dead TCC entry so it doesn't linger in
# System Settings pointing at a removed binary.
tccutil reset Accessibility "$BUNDLE_ID" 2>/dev/null || true

# Keychain entries (best-effort)
security delete-generic-password -s "$BUNDLE_ID" 2>/dev/null || true

# ── Done ───────────────────────────────────────────────────────────────────────
echo ""
info "Easy Complete has been fully uninstalled."
echo ""
echo "  To remove the ~/.local/bin directory itself (if empty):"
echo "    rmdir ~/.local/bin 2>/dev/null"
echo ""
echo "  Reload your shell to apply PATH changes:"
echo "    exec \$SHELL"
