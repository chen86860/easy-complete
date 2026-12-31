# Changelog

**English** · [简体中文](./CHANGELOG.zh-CN.md)

## Unreleased

- new: completions for `tui`, the Vercel Labs toolkit for terminal apps (#397, thanks @TensorFace)
- fix: GitHub CLI 2.107 completions include review attachments and repository hash algorithms
- change: the settings window matches macOS System Settings more closely: smaller switches and buttons, updated spacing and colors, and a title and sidebar that dim when the window is inactive
- change: Settings › Autocomplete has a Command Sources group for `--help` learning and its cache
- change: Only Complete Installed Commands is no longer shown in Settings and stays on. If it hides a command you do have, turn it off with `ec settings autocomplete.onlyInstalledCommands false`
- fix: Tab returns to the first suggestion after the last one; stepping through the list no longer inserts an option such as `--help` on the way, or changes what you typed when names differ in case or match fuzzily
- fix: with Show Only After Tab on, Tab completes a single match directly instead of only opening the list

## v2.12.0 - 2026-12-14

- new: completions for `biome`, `opencode`, `orb` / `orbctl`, `jj` (Jujutsu), `lazygit`, and `duckdb`
- change: refresh `zoxide` (0.11), `mise` (2026.12), and `atuin` (18.26) completions with newly added subcommands and options such as `zoxide edit`, `zoxide import`, `mise skills add`, `mise bootstrap pull`, and `atuin hub`
- new: load custom personal completion specs from `~/Library/Application Support/easy-complete/specs/` (overrides built-in specs and works without enabling developer mode; legacy `~/.fig/autocomplete/build/` is no longer read)
- new: `--help` learning now resolves `mise`, `volta`, `asdf`, and simple `exec` wrapper shims, extracts pipe-delimited and `(one of: ...)` option choices, and adds a Clear Cache button in Settings › Autocomplete
- change: skip built-in completions for commands not installed in your shell environment; shell builtins, functions, aliases, and remote sessions still work, and you can turn this off in Settings › Autocomplete (#365)

## v2.11.0 - 2026-12-07

- change: the app is smaller, and setting up the input method no longer runs Python
- fix: other users on the same Mac can no longer connect to Easy Complete, and completion scripts in a project's `.fig/autocomplete/build/` folder load only in developer mode, so opening a terminal in a downloaded repository can't run them
- fix: number keys pick a suggestion again, exact-case matches sort first again, and text inserted by script-based suggestions has its special characters escaped
- fix: saving a list setting, such as disabled commands, no longer reports "Error saving", and switching the dashboard language no longer flashes the permission screen
- fix: Backspace in `ecterm` deletes the right amount after Chinese text or emoji, and `ec://dashboard/...` links open the settings window even when it is closed
- fix: crashes and freezes in `ecterm` (pasting invalid UTF-8, bursts of output), in the input method helper, and in suggestions for commands such as `FOO= cmd`
- fix: `scripts/uninstall.sh` no longer closes the terminal it runs in, and keeps shell config files that are symlinks

## v2.10.0 - 2026-11-30

- new: a command without built-in completions gets its subcommands and options from its own `--help`, read once per installed version. Only compiled programs and Python, Node or Ruby scripts are run, never macOS system tools. Turn it off with "Learn Commands From Their Help" in Settings › Autocomplete (#280)
- new: completions for `ghostty`, `ffprobe`, `diskutil`, `hdiutil`, `git lfs` and `sv` (the Svelte CLI). Themes, fonts, codecs, disks and attached images come from your Mac, and the commands that erase or overwrite disks are marked as dangerous (#337–#342, thanks @kitschpatrol)
- change: `atuin` completions match atuin 18.25, adding `threads`, `mcp`, `config`, `daemon`, `scripts`, `doctor` and the other commands added since the spec was written, and dropping `server` and `uuid`
- change: `gh`, `mise` and `uv` completions catch up with gh 2.105, mise 2026.11 and uv 0.13, adding the commands and options their specs were missing, such as `gh release create`, `gh discussion`, `mise dotfiles`, `mise bootstrap`, `uv auth` and `uv format`

## v2.9.0 - 2026-11-23

- new: suggestions work in Orca and Antigravity IDE (#268, thanks @MichaelChene)
- change: `ec uninstall` removes everything Easy Complete installed, the app included; a Homebrew install is removed with `brew uninstall --zap` (#283, #287, #290)
- change: `ec --help` lists `ec uninstall` and `ec debug` (#283)
- change: the Accessibility setup guide also suggests the list's + button, for when dragging the app in does not work (#302)
- fix: a completed name containing `;`, a backquote, or a `$` in a file name is quoted, so pressing Enter cannot run part of it as a command (#305)
- fix: a CLI older than every versioned spec gets the oldest spec instead of the newest, so pnpm 9 gets pnpm 10 completions (#272, thanks @joshuaallgaier2-cmd)
- docs: [docs/how-it-works.md](./docs/how-it-works.md) explains how Easy Complete reads what you type, places the overlay and inserts completions
- docs: new [ACCESSIBILITY.md](./ACCESSIBILITY.md) (#297) and a Chinese CONTRIBUTING.zh-CN.md (#266)

## v2.8.0 - 2026-11-16

- new: completions for `magick` (ImageMagick 7), `llm`, `exiftool`, `osxphotos` and `gittower`. Option values such as color spaces, models and tag names come from the tool installed on your Mac (#238–#242, thanks @kitschpatrol)
- new: each DMG carries a build provenance attestation. `gh attestation verify Easy-Complete-arm64.dmg --repo chen86860/easy-complete` confirms it was built by this repository's release workflow
- change: Easy Complete now requires macOS 13 Ventura or later. macOS 12 is no longer supported, and Macs on it stay on 2.7.0
- change: `pnpm` completions match the version you have installed: pnpm 10, 11 and 12 each get their own commands and options (#237, thanks @kitschpatrol)
- fix: the selected theme in Settings › Appearance is outlined in your system accent color instead of always blue
- fix: script-based suggestions no longer disappear when `autocomplete.scriptTimeout` is set to 0 or a negative number
- docs: CONTRIBUTING.md explains how to add or fix completions for a CLI, step by step

## v2.7.0

- new: if a terminal on your Mac needs the input method (Ghostty, Kitty, WezTerm, Zed and others), setup now asks for it and names the terminals. You can skip it, and it won't ask again
- new: the setup screen links to the privacy policy next to the usage-data switch
- change: update prompts always ask before installing. The "Automatically download and install updates" checkbox is gone, because a menu bar app rarely quits and silent install-on-quit left people on old versions
- change: history suggestions read your shell's history file directly instead of starting a login shell that ran your whole shell config
- change: a new terminal starts faster: each shell config file runs `ec` once instead of twice
- change: a fresh install sends no usage data until first setup is finished, and turning usage data off deletes everything kept locally for it
- change: theme previews in Settings come from the popup's own theme files, so they match what you see in the terminal
- change: the setup screen and Settings follow macOS conventions more closely: shorter copy, one default button, VoiceOver names for every control, arrow keys in the theme picker, and Escape no longer closes the window
- fix: suggestions appear over full-screen terminals such as iTerm2 and IntelliJ, and on the monitor you are typing on (#221, thanks @EmreErinc)
- fix: apps that are still starting up, such as JetBrains IDEs, are now tracked instead of ignored
- fix: clicking a suggestion no longer takes focus away from the terminal
- fix: fish history no longer drops your most recent commands from history suggestions
- fix: update the bundled SQLite for CVE-2026-119375
- docs: install with `brew install chen86860/tap/easy-complete`, no `--cask` needed
- docs: add a trademark policy for the Easy Complete name and icon

## v2.6.0

- new: turn off completions for specific commands in the settings window
- new: when you are already up to date, the update dialog links to the version history
- change: Easy Complete no longer records the commands you run. History suggestions read your shell's own history, so its rules apply, such as skipping commands that start with a space. On launch, the app deletes the history that earlier versions kept in `data.sqlite3` and in the plain-text `history` file
- change: the input method logs errors only, not every app you type in. The old log is deleted on update
- change: the completion overlay no longer loads images from the web. Spec icons ship with the app instead of coming from GitHub and tool websites; an icon whose source is gone shows the generic icon
- change: `ec issue` no longer attaches your `PATH` or current directory. It attaches the running app version, your terminal and its version (`TERM_PROGRAM`), and which `ec doctor` checks pass
- change: `ec uninstall` and `scripts/uninstall.sh` also delete the logs
- change: anonymous usage stats now include the system language, and record each first-run milestone (first terminal session, first suggestion shown and accepted, setup steps) once per install. `ec telemetry disable` still turns all of it off
- change: the settings window is reorganized into General, Autocomplete, Appearance and About, with a System Settings look, native switches and pop-up buttons, and a description for every setting
- change: refresh the packages suggested after `npx`, `pnpx` and `bunx`. Retired Fig tools and deprecated packages are gone; current tools such as `@tanstack/cli`, `create-vite`, `create-expo-app`, `shadcn`, `vitest` and `wrangler` are in
- fix: bash history now appears in history suggestions
- fix: settings changed outside the app, such as `ec telemetry disable` or `ec settings app.disableAutoupdates true`, apply to the running app without a restart
- fix: the settings window follows the system accent color, and keeps following light and dark mode after you switch
- fix: the Launch at Login switch no longer flips back while it applies
- docs: the privacy page and README list every network request the app can make, what stays on your Mac, and how to turn each one off

## v2.5.0

- feat: granting Accessibility is now drag and drop. Click "Grant Accessibility", then drag Easy Complete from the small panel into the System Settings list
- feat: support the Herdr terminal (#205)
- fix: the input method is now optional. Terminal.app and iTerm2 never needed it, and declining it no longer blocks the settings window or asks again after updates (#206)
- change: no more macOS "would like to control this Mac" pop-up at launch. If Accessibility stops working, for example after reinstalling, the settings window opens to fix it
- change: the macOS prompt for the input method now names Easy Complete, and the setup page explains it only reads the cursor position, never what you type
- change: Rex now shows the correct icons for Claude Code, Codex and other agents

## v2.4.1

- fix: the main process no longer grows without bound. Every Accessibility attribute read leaked one `AXUIElement`; after 3 hours the app held 4.3 million of them (~350 MB). Footprint now stays around 50 MB (#203)
- perf: shell history is no longer parsed and kept in memory at startup when history suggestions are off, halving the completion popup's memory (148 MB → 74 MB). Argument history for specs such as `ssh` and `scp` is loaded the first time it is needed (#203)
- change: the history mode (`beta.history.mode`) now defaults to off. Turn it on under Behavior → History to see past commands in the popup
- change: remove the Ctrl+R history mode toggle and the "Use Up Arrow for History" setting (`autocomplete.navigateToHistory`). Ctrl+R now reaches the shell's own reverse search

## v2.4.0

- feat: support the Kiro terminal (`dev.kiro.desktop`). Like the other VS Code based editors, the completion popup follows the caret of its integrated terminal (#201)
- feat: add a "Receive Beta Updates" toggle under Settings → About → Updates (`app.betaUpdates`, off by default). When on, Easy Complete checks a separate beta update feed and installs prerelease builds; stable releases still reach you from there
- fix: pressing Enter on a line that starts with `#` no longer rewrites it into a failing `ec translate '…'` command left over from Amazon Q. The `ai.terminal-hash-sub` setting is removed and `#` lines reach the shell untouched
- fix: Settings now shows the defaults the app actually uses (Insert Trailing Space on, Font Size 12.8, Max Width 320); the dashboard and the popup read every default from one shared table
- fix: left clicks on the menu bar icon are no longer swallowed on macOS 27 (`tray-icon` 0.26.1, `muda` 0.21.2, `tao` 0.37.1), and the icon keeps its 18 pt size
- fix: `ecterm` no longer crashes when the Nushell hint color contains an unclosed `/*` comment
- fix: `ec doctor` and the setup page no longer report the shell integration as needing setup when Otty's guarded shell integration block sits below ours in `~/.zshrc` or `~/.bashrc`
- fix: update dependencies with published security advisories, including `rustls`, `time`, `h2`, `crossbeam-epoch`, `event-listener`, `quinn-proto`, `zod` and `dompurify` (website)
- chore: update `wry` from 0.49.0 to 0.57.0, which fixes a race between closing a webview and answering its custom protocol requests (the area of the #199 crash) and asynchronous custom protocol requests that never got a response
- chore: remove leftover Amazon Q code that no longer did anything (inline shell completion scripts, the `FigAutosuggestionColor` prompt report, `ec _ callback`, the SSH remote-install prompt) and the Nushell crates pulled in by `shell-color` (56 packages)
- ci: release tags run the full CI suite before building, and the Rust and npm lockfiles are audited for advisories on every change and weekly

## v2.3.9

- fix: running `ec doctor`, `ec launch` or another command that starts the app no longer deletes `desktop.sock` while Easy Complete is still running. When the app-running check misses a live app, for example inside a sandbox that blocks LaunchServices such as an AI agent's command runner, the socket used to be removed and completions stopped in every terminal until `ec restart`. The socket is now removed only when nothing is listening on it (#199)
- fix: a crash (`EXC_BAD_ACCESS` on a `tokio-rt-worker` thread) when a webview was released while one of its `ecresource://` or `spec://` requests was still being answered. Update `wry` from 0.48.1 to 0.49.0, which keeps the webview alive until the response is delivered (#199)
- chore: upgrade the Rust toolchain from 1.87.0 to 1.97.0 and fix the new clippy lints (mostly nested `if` collapsed into let-chains). 1.98+ stays blocked by `apple-bundle` 0.1.4, which no longer compiles there
- chore: upgrade Node from 22 to 24 LTS (`engines.node` is now `>=24 <25`) and the mise Python pin from 3.11 to 3.13
- chore: update `rustls-webpki` from 0.103.15 to 0.103.16 and `webpki-roots` from 1.0.3 to 1.0.10

## v2.3.8

- fix: `ecterm` no longer crashes with `index out of bounds` when started on a zero-sized terminal, such as a pane restored from a resurrected Zellij session. The terminal size is now clamped to at least 1 line × 2 columns (#191)

## v2.3.7

- change: shells in herdr panes no longer launch `ecterm`, restoring the behavior from v2.3.5
- fix: update dependencies with published security advisories: `vitest` 4.1.11, `rand` 0.8.6 / 0.9.3 / 0.10.3, and on the website `js-yaml` 4.3.2 and `sharp` 0.35.4 (via wrangler 4.136)
- chore: remove unused internal crates (`fig_test_utils`, `figterm2`, the `fig_desktop` fuzz target) and unreferenced icon assets

## v2.3.6

- fix: shells in herdr panes now launch `ecterm`, so the completion dropdown appears inside herdr. The herdr server inherits `Q_TERM` from the ecterm session it was started in, and every pane inherited it too, so panes were treated as already wrapped and skipped. herdr is now treated as a multiplexer like tmux and Zellij. Stop the running server with `herdr server stop` after updating so new panes pick up the fix

## v2.3.5

- change: Tab now moves down one suggestion when there is no shared prefix left to insert, instead of shaking the window and doing nothing. Inserting a shared prefix is unchanged, so only the previously dead keypress behaves differently — together with Shift+Tab this makes Tab navigate the list in both directions (#188)
- feat: add a Tab Key setting to Settings → Behavior → Keyboard & Insertion, choosing between inserting the shared prefix, moving down, accepting the selected suggestion, or the combined defaults. Keybindings had no dashboard entry before and could only be changed with `ec settings autocomplete.keybindings.tab`; the new value applies to terminals opened afterwards

## v2.3.4

- fix: require both stdin and stdout to be interactive terminals before launching `ecterm`, preventing desktop Homebrew installs and other redirected shell sessions from failing with `stdin and stdout must both be tty handles`
- change: stop migrating, deleting, or rewriting Amazon Q and Fig files during installation, shell setup, login-item reconciliation, and uninstallation; Easy Complete now manages only its own files and registrations
- chore: remove unused legacy integration checks, migration helpers, constants, and inactive `figterm` modules

## v2.3.3

- feat: bundle an autocomplete spec generated directly from the `ec` CLI, so Easy Complete's own commands and options stay in sync with the shipped binary
- change: remove the inherited `ec-chat` feature, SSH integration, inline shell completion command, multiplexer, and obsolete Amazon Q authentication, CodeWhisperer, profile, and telemetry surfaces
- change: consolidate application updates on Sparkle while preserving background checks, automatic downloads, the Check for Updates dialog, and `ec update`; remove the legacy Amazon-hosted updater
- chore: remove orphaned internal commands, unused settings, dead protocol messages, and unsupported installer code

## v2.3.2

- fix: render the menu bar icon at Retina resolution with smooth edges while preserving its original shape (#187)
- fix: add transparent margins to the app icon so its size matches neighboring icons in the Dock and Finder (#186)

## v2.3.1

- fix: launching Easy Complete while it is already running now reopens the settings window on macOS — LaunchServices reopens the existing process instead of starting a second one, so the "already running" path never ran, and the app's own reopen handler was dead code because tao's app delegate already implements that selector. This is the only way back to the dashboard once the menu bar icon is hidden

## v2.3.0

- feat: add a Show Menu Bar Icon toggle to Settings → Behavior, so the menu bar icon can be hidden without a third-party menu bar manager — the app already applied the underlying `app.hideMenubarIcon` setting live, it just had no switch in the dashboard
- change: update the bundled completion specs to `@chen86860/autocomplete-specs` 3.1.0, adding 19 specs (`glab`, `grok`, `herdr`, `hf`, `llama-cli`, `llama-server`, `markitdown`, `mise`, `mkcert`, `ninja`, `protoc`, `swiftlint`, `tesseract`, `whisper-cli`, `xcbeautify`, `xz`, `yq`, `yt-dlp`, `zstd`) and refreshing the `claude`, `codex`, and `copilot` specs

## v2.2.2

- fix: order shell history suggestions most-recent-first — history is read oldest-first and deduplication kept the earliest occurrence, so typing `git` put a long-forgotten command at the top of the list instead of the `git status` run a minute earlier. History argument values now follow the same order

## v2.2.1

- fix: ignore caret positions reported without a usable rectangle, which input method clients send once their window is gone — the all-zero rectangle resolved to the screen origin and pinned the suggestion popup to the corner of the primary display, so on a multi-monitor setup it appeared on a different screen than the terminal
- fix: hide the suggestion popup when focus moves between elements of one window in VS Code, Cursor, Windsurf, and other Electron terminals — clicking the editor, the sidebar, another terminal pane, or closing a terminal tab changes neither the focused window nor the active application, so the popup used to stay on screen until something else happened to hide it
- fix: drop the cached terminal caret element when focus moves, so the popup no longer anchors itself to the pane the user just left
- fix: check the Accessibility permission on every launch instead of once per version, so a same-version reinstall no longer leaves the app silently inert — replacing the bundle invalidates the grant while leaving the checkbox in System Settings ticked
- feat: show a warning and a repair entry in the menu bar when the Accessibility permission is missing, which is the only surface a silent launch has, and refresh it as soon as the permission is granted or revoked

## v2.2.0

- fix: stop resizing the autocomplete window when the requested size is unchanged, and stop collapsing it to 1x1 while hidden — both made WKWebView replace its backing graphics surfaces, so memory grew with every keystroke and every show/hide cycle
- fix: rebuild the hidden autocomplete webview once it gets old or has absorbed a very large number of resizes, releasing the graphics surfaces WebKit retains, and drop the fixed 24-hour page reload it replaces
- change: relicense the project under the MIT License alone, ship `LICENSE`, `NOTICE`, and a generated `THIRD_PARTY_NOTICES.txt` inside the app bundle, and verify that payload during the release build
- feat: add an Open Source Licenses entry to the dashboard's About section that opens the bundled license files
- change: restore AppKit's native traffic-light placement and realign the dashboard sidebar around it, with tighter nav rows and macOS-style section labels
- build: upgrade React to 19, zustand to 5, ESLint to 10, the Protobuf stack to Buf 2.13 / Prost 0.14, and the rest of the Rust and TypeScript dependency tree
- docs: add a documentation hub, per-terminal setup guides for Ghostty, Otty, kitty, WezTerm, Alacritty, Zed, and iTerm2, and Simplified Chinese versions of the main site pages
- change: move the privacy policy to `/privacy-policy` (the old URL redirects), give each page its own sitemap `lastmod`, and declare hreflang alternates for the translated pages

## v2.1.1

- fix: show shell history in the suggestion list again when History Mode is left at its default — the dashboard displayed "Show with completions" while the setting had never been written, and the code treated the unset value as off
- fix: stop sending an empty terminal session id from `Process.run`, which arrived as `Some("")` and failed UUID parsing host-side, silently leaving the zsh, bash, and fish history sources empty on every launch
- fix: derive the current shell from the edit buffer context instead of the pre-exec `processDidChange` notification, so history is available before the first command of a session is run
- fix: recompute suggestions when a history source finishes loading, instead of leaving the list without history until the next keystroke or settings change
- fix: fall back to the recorded history database when the shell-specific source is unavailable, matching the existing behaviour for history argument suggestions
- change: replace the history suggestion emoji with a rotate-clock glyph on a rounded tile, matching the icon style of the surrounding suggestions
- change: turn Hide Immediately Execute into a positive Show Immediately Execute toggle, so enabling it reveals its sub-options rather than hiding them
- change: render sub-settings as an indented inset group following macOS System Settings, and drop descriptions that only restated their label
- change: token the dashboard palette into semantic CSS variables so light and dark mode stay in sync

## v2.1.0

- change: shell integration now stands down entirely when the desktop app is not running, so VS Code Terminal Suggest, Otty, and other terminals keep their own completions. This is decided when the shell starts, so a terminal opened before the app is running stays uninstrumented for that session — open a new terminal after launching Easy Complete
- fix: subscribe to macOS accessibility notifications correctly in release builds, where undefined behaviour previously made every subscription report failure and left the popup unable to follow the focused window
- fix: keep tracking a window when it rejects only some accessibility notifications, instead of abandoning the whole application
- fix: stop observing Easy Complete's own windows, which made showing the popup look like an app switch and hid it again immediately
- fix: restore first-token command completion, sourcing aliases and the full PATH from a login shell with a 1.5s budget and an automatic non-login fallback
- fix: convert `Process.run` timeouts to protobuf `Duration` with the correct millisecond-to-nanosecond factor
- fix: preserve framework symlinks when installing to `/Applications` so the bundle passes `codesign --verify --deep --strict` and the Sparkle updater stays valid
- feat: add Otty and ChatGPT (Codex) terminal support, including input-method cursor tracking for Otty and xterm.js caret detection for Codex
- feat: coexist with Otty-managed shell rc files instead of reporting the integration as broken when Otty owns the end of the file
- feat: add a silent launch setting that starts the app in the background without opening the settings window
- feat: expose the auto-execute row as a parent toggle with trailing-space and dangerous-command sub-options, and add a first-token completion toggle
- feat: build the autocomplete and dashboard webviews on demand and release them when idle, and apply `autocomplete.keepReady` changes without a restart
- feat: localize the settings UI with English and Simplified Chinese, and add the Claude Light autocomplete theme
- fix: prevent dangerous suggestions from reaching the auto-execute row through the current-token fallback path
- change: disable autocomplete WebView DevTools in release builds and opt out of the macOS AutoFill helper
- build: honour `CARGO_TARGET_DIR` when assembling the app bundle
- fix: patch the open npm advisories in both lockfiles and cover the standalone website project with Dependabot

## v2.0.50

- fix: preserve Sparkle-generated delta files by normalizing their space-based filenames before appcast cleanup, and fail releases when delta assets are missing or mismatched
- change: simplify the `ec` command surface by removing obsolete `setup` and `theme` commands, hiding internal commands, and adding version and project information to help output
- fix: make `ec issue` use GitHub's standard title/body URL, route `ec update` through the native Sparkle updater, and install shell integration through the supported integrations command
- build: replace the broken pnpm 11.13.0 pin with pnpm 11.14.0 so local and release builds can complete

## v2.0.49

- feat: add an official `chen86860/homebrew-tap` Cask so Easy Complete can be installed with one Homebrew command
- docs: make Homebrew the recommended installation path in the English and Chinese READMEs and on the website, while retaining the signed DMG as a manual alternative

## v2.0.48

- fix: keep only the current release item and its referenced delta files in the Sparkle appcast, preventing stale update entries from pointing at assets that are not uploaded with the new release
- change: make the settings window feel more native by disabling browser context menus, Inspect Element, and chrome text selection in production while preserving editable-field selection and full inspector access in local debug builds

## v2.0.47

- fix: restore the proven React 18, react-window 1, and Zustand 4 autocomplete runtime after the v2.0.46 migration prevented the suggestion panel from opening on terminal input
- change: keep the compatible Vite 8, Vitest 4, and broader build-tool upgrades while returning the autocomplete list, resize observer, and state updates to their stable implementations
- fix: correct the local installer repository and build-script paths so it assembles and installs the app from the repository root
- feat: add installation, troubleshooting, Ghostty, and Fig-alternative website guides with route-specific SEO metadata
- test: validate the rollback with production builds, lint, 177 passing tests, and an installed-app terminal smoke test

## v2.0.46

- change: upgrade the frontend runtime and build stack to React 19, Vite 8, Vitest 4, TypeScript 6, Zustand 5, Zod 4, and react-window 2, while keeping Tailwind on the latest Safari 15-compatible v3 release
- change: replace the React 18-only resize-observer wrapper with the native browser API, migrate list virtualization and stricter Zustand state updates, and align dashboard inputs and hooks with React 19 behavior
- chore: refresh compatible lint, formatting, codegen, and workspace dependencies; remove deprecated types and unused lint plugins; migrate Vitest workspace configuration; pin patched transitive dependencies so the dependency audit is clean
- test: validate the upgrade on Node 22.23.1 with repeated full builds, coverage tests, and shuffled test ordering (177 tests passing)

## v2.0.45

- fix: render path-backed file and folder suggestion icons as real images, with built-in icon fallbacks when local icon loading fails
- change: modernize the embedded webviews to a Safari 15 target, remove legacy browser/polyfill dependencies, and align local and CI tooling on Node 22.23.1 with pnpm 11.13.0
- change: make the macOS distribution pipeline ARM64-only end to end; remove obsolete universal/Linux/Windows Makefiles and Linux packaging assets, strip Intel slices from Sparkle before signing, and reject non-ARM binaries during app and DMG assembly
- chore: remove deprecated or unused frontend types and dependencies, prune the lockfile, quiet API request code generation, and correct the CLI crate/binary names in the README files

## v2.0.44

- feat: replaced the unconditional macOS LaunchAgent with a user-controlled launch-at-login integration: macOS 13+ now uses `SMAppService.mainAppService`, while macOS 12 keeps a non-`KeepAlive` LaunchAgent fallback
- fix: synchronized the Launch at Login setting with the actual system registration, migrated and removed both historical LaunchAgents, kept login launches silent, and made uninstall fully unregister every startup entry
- change: set macOS 12 as the explicit minimum deployment target in both the Rust build and the app bundle metadata
- chore: migrated formatting from nightly-only rustfmt options to the pinned stable toolchain, updated CI/setup/docs, and mechanically reformatted the Rust workspace

## v2.0.43

- fix: deliver webview emit events even while the autocomplete window is disabled, so settings changes such as the autocomplete theme take effect immediately while the dashboard is focused instead of remaining stale until restart
- fix: keep the Dashboard on its native macOS accent color when switching themes; the theme setting now affects only the autocomplete dropdown
- chore: remove unused upstream `figterm` / `fig-api` test harnesses, the standalone shell-startup profiler, and the stale model ZIP Git LFS rule; none were wired into this fork's CI or workspace

## v2.0.42

- feat: simplified the settings panel from five sections to three (Appearance, Behavior, About) — History settings now live in a card inside Behavior, and the Advanced tab is gone
- feat: removed rarely-used and dangerous options from the settings UI (auto-executing dangerous commands / git aliases, run-after-space, script timeout, and other niche toggles); all of them remain configurable via `ec settings`
- feat: restructured the About page — issue reporting now sits inside Troubleshooting next to the `ec doctor` diagnostic, GitHub / Release Notes moved to a footer above the license line, the version badge copies version info on click, and descriptions were tightened throughout
- feat: the dashboard window now uses native macOS vibrancy with window-focus-aware styling
- change: the default theme is now `github-dark`, and Launch at Login defaults to off

## v2.0.41

- feat: expanded the anonymous telemetry event set — `daily_heartbeat` (active-device tracking, sent at most once per 24h), `integration_installed` (with an `integration` property), `app_uninstalled` (reported by `uninstall.sh`), and an `is_startup` property on `app_opened` to distinguish login-item launches from manual opens
- feat: high-frequency autocomplete events (`autocomplete_shown` / `autocomplete_accepted`) are now aggregated locally in SQLite and reported in bulk as `count_*` properties of the daily heartbeat — one request per day instead of one per keystroke
- feat: telemetry events now carry `shell` (login shell) and `terminal` (best-effort emulator detection) as common properties
- fix: telemetry events that fail to send are persisted to an offline queue (`telemetry_queue.jsonl`, capped at 200 events, original timestamps preserved) and retried on the next launch or next successful send, instead of being silently dropped
- fix: the telemetry HTTP client now sends an `easy-complete/<version>` User-Agent — UA-less requests were blocked outright by Cloudflare bot protection in front of the analytics proxy
- fix: registered the previously dangling `ec telemetry` subcommand (`enable` / `disable` / `status`, plus a hidden `track` used by install/uninstall scripts); CLI-origin events now await delivery before the process exits
- fix: the dashboard "Report an issue" link now points to the repository issues list instead of the template chooser

## v2.0.40

- fix: updated bundled completion specs to `@chen86860/autocomplete-specs@3.0.7`, fixing the `pnpm` spec runtime import crash that prevented the autocomplete dropdown from opening for `pnpm`
- test: the upstream specs package now smoke-imports built spec files after compilation, so top-level runtime errors in generated specs fail before they can ship downstream

## v2.0.39

- feat: updated bundled completion specs to `@chen86860/autocomplete-specs@3.0.6`, refreshing standard-library specs such as `bun`, `npm`, `pnpm`, `rush`, `yarn`, and keeping the existing `aws` / `az` exclusions
- chore: manage `@chen86860/autocomplete-specs` as a root npm devDependency pinned by `package.json` and `pnpm-lock.yaml`; `sync-bundled-specs.mjs` now reads the installed package from `node_modules` by default instead of downloading a tarball from the npm registry

## v2.0.38

- perf: excluded the `az` (Azure CLI) namespace from bundled completion specs alongside the existing `aws` exclusion, shrinking `bundle/specs` from ~40MB to ~31MB (most users never touch either cloud CLI)
- docs: split the changelog into an English `CHANGELOG.md` and a Chinese `CHANGELOG.zh-CN.md`, matching the existing `README.md` / `README.zh-CN.md` convention; `scripts/bump-version.sh` and `CLAUDE.md` now remind you to add an entry to both files on every release

## v2.0.37

- feat: updated bundled completion specs to `@chen86860/autocomplete-specs@3.0.5`, adding built-in specs for `bash`, `corepack`, `pbcopy`, `sha256sum`, `sleep`, `xattr`, and refreshing standard-library specs such as `brew`, `bun`, `copilot`, `gh`

## v2.0.36

- feat: updated bundled completion specs to `@chen86860/autocomplete-specs@3.0.4`, refreshing `claude`, `dynamic`, `gemini`, `pnpm` specs

## v2.0.35

- perf: added a `dist` release build profile (thin LTO + `codegen-units=1` + `strip` + `panic=abort`), substantially shrinking distributed binaries (e.g. `ec` 18.9MB → 8.6MB) without slowing down local `cargo run --release` iteration
- perf: removed dead code / debug-only polyfills from the autocomplete overlay's main bundle (`@juggle/resize-observer`, `util`, `deep-object-diff` are now dynamically loaded on demand or inlined), shrinking the main chunk from 632KB to 545KB
- ci: added a smoke build for the `dist` profile to surface release-build-specific issues (`panic=abort`/LTO/strip) earlier

## v2.0.34

- feat: bundled completion specs now sync from the npm package `@chen86860/autocomplete-specs`, replacing the old GitHub release zip update flow
- feat: updated bundled completion specs to `@chen86860/autocomplete-specs@3.0.3`, continuing to derive `index.json` from the actual file tree to preserve diff-versioned specs such as `dynamic`

## v2.0.33

- feat: updated bundled completion specs to the `spec-build-number-0.4.0` release of `chen86860/autocomplete-specs`, refreshing standard-library specs such as `claude`, `codex`, `gemini`, `dynamic`

## v2.0.32

- feat: updated bundled completion specs to the `spec-build-number-0.3.0` release of `chen86860/autocomplete-specs`, adding standard-library specs such as `claude`, `codex`, `gemini`, `uvx`
- fix: added a fallback for named Fig icons in the command palette that aren't covered by bundled resources, fixing blank document icons for suggestions like `pnpm dev` package.json scripts

## v2.0.31

- fix: fixed named `fig://icon?...` icons in the command palette being incorrectly rewritten into invalid static asset paths, which left some commands with a blank placeholder instead of an icon
- test: added regression tests for command palette icon URL conversion to ensure named Fig icons and external URLs are no longer mishandled

## v2.0.30

- fix: the release appcast now generates up to 8 deltas by default and pulls the 8 most recent stable releases as Sparkle archive input, covering more upgrade paths from older versions to the latest
- fix: kept appcast delta URLs consistent with GitHub release asset filenames, preventing Sparkle from falling back to the full DMG due to delta 404s

## v2.0.29

- fix: the dashboard now explicitly activates the macOS app when opened from the menu bar or a second launch, avoiding an occasional issue where "show desktop" was triggered and pushed the window into a corner

## v2.0.28

- feat: Fuzzy Matching in settings now defaults to on; both the settings page and the autocomplete runtime default to fuzzy search enabled when the user hasn't written a value to config
- chore: added a shared default-settings entry point to prevent the settings page's displayed state from diverging from actual autocomplete behavior

## v2.0.27

- feat: shipped the repo cleanup and CI quality gate as a stable release, including removal of a duplicate autocomplete package, Easy Complete branding/release metadata cleanup, and PR CI gate plus Rust/JS test fixes
- fix: the release workflow now applies stricter SemVer prerelease detection for `alpha` / `beta` / `rc` tags, preventing prerelease versions from leaking into the stable Sparkle appcast

## v2.0.26

- feat: the Sparkle release pipeline now supports delta updates: release CI keeps the stable DMG download entry point while also generating a versioned Sparkle full-update DMG, pulling recent historical releases as archive input, and uploading `appcast.xml` plus `.delta` update packages
- docs: updated the Sparkle release documentation with delta update CI behavior, local generation commands, and the release assets that need to be uploaded

## v2.0.25

- feat: updated bundled completion specs to the `spec-build-number-0.2.0` release of `chen86860/autocomplete-specs`, and regenerated the bundled `bundle/specs`

## v2.0.24

- feat: added `info!`-level logging to the auto-update path (scheduled-check arming, Sparkle framework loading, updater ready and disabling auto-download, manual/background check triggers, activating the app before the scheduled update prompt) — previously everything was logged only at `debug!` while `fig_log` defaulted to ERROR, leaving no logs to diagnose with; the full auto-update timeline can now be observed with `Q_LOG_LEVEL=info`
- fix: changed the tray's "update unavailable" message from the misleading _"Sparkle.framework is not bundled in this build"_ to an accurate description (the updater failed to start: framework missing or initialization failed, see logs for detail)

## v2.0.23

- fix: found the real root cause of auto-update still "not working" — when a background check found a new version, Sparkle's `automaticallyDownloadsUpdates` (leftover `SUAutomaticallyUpdate` default of YES) triggered a **silent download and install**, but this app is ad-hoc signed with `SUEnableInstallerLauncherService` disabled, so the privileged install could never complete — resulting in neither a prompt nor a successful install (only manual checks could prompt). Now `setAutomaticallyDownloadsUpdates: NO` is explicitly set after creating the updater, forcing background checks to show a prompt, and the dirty default is self-healed by rewriting it on every launch
- fix: added `ECSparkleUserDriverDelegate` (`SPUStandardUserDriverDelegate`) so that scheduled-check prompts for the `LSUIElement` menu-bar agent appear immediately in front, instead of being deferred by Sparkle's gentle-reminder behavior — `standardUserDriverShouldHandleShowingScheduledUpdate…` returns `YES`, and `willHandleShowingUpdate` calls `activateIgnoringOtherApps:`

## v2.0.22

- feat: completion specs are now fetched from Releases on the self-maintained fork [`chen86860/autocomplete-specs`](https://github.com/chen86860/autocomplete-specs) (its CI compiles `src/*.ts` and publishes `specs.zip`); `sync-bundled-specs.mjs` downloads the zip and derives `index.json` from the file tree itself; the old per-file CDN sync is kept as a fallback
- feat: the spec source is now **pinned to a fixed release tag** (`SPECS_TAG`, defaulting to `spec-build-number-0.1.0`) rather than `latest`, so builds are reproducible and never change silently; overridable via `BUNDLED_SPECS_TAG` / `BUNDLED_SPECS_RELEASE_ZIP`
- docs: updated the Bundled Specs section in CLAUDE.md to describe the new source and version-pinning mechanism

## v2.0.21

- perf: trimmed the bundled completion specs — `sync-bundled-specs.mjs` added `BUNDLED_SPECS_EXCLUDE` (defaulting to excluding `aws`), filtering both the on-disk files and `index.json`; bundle size dropped from ~76 MB to ~40 MB (AWS CLI specs are ~36 MB / 419 entries and most users never trigger them)
- feat: the bundled `Info.plist` now includes `LSApplicationCategoryType` (app category) and `NSHumanReadableCopyright` (copyright notice), with the copyright year auto-generated and overridable via the `COPYRIGHT` environment variable
- chore: regenerated `icon.icns`, `AppIcon.iconset`, and per-size icon PNGs from the source `icon.png` so all three stay in sync
- chore: removed `bundle/dmg/VolumeIcon.icns`, which wasn't referenced by any build script
- docs: added a "Bundled Specs" section to CLAUDE.md describing the specs build/exclusion mechanism and the no-network-fallback runtime behavior

## v2.0.20

- fix: fixed auto-update "not detecting automatically" — as an `LSUIElement` background agent, the app couldn't show Sparkle's first-run authorization dialog, which silently disabled scheduled checks; the updater now explicitly sets `setAutomaticallyChecksForUpdates: YES` after creation, and the bundled `Info.plist` declares `SUEnableAutomaticChecks` and `SUScheduledCheckInterval` (1 day)
- feat: added a Troubleshooting card to the settings panel's About page, guiding users to run `ec doctor` in the terminal for diagnostics (the command can be copied with one click)

## v2.0.19

- feat: added the `fig_telemetry` crate, wiring up PostHog telemetry (install count, open count, version distribution), injected via compile-time environment variables `POSTHOG_ENDPOINT` / `POSTHOG_API_KEY`, silently disabled when unconfigured
- feat: reported events now include `app_name`, `app_version`, `os_version`, and an anonymous `device_id` to distinguish clients
- feat: added a telemetry notice section and toggle at the bottom of the onboarding permission gate (enabled by default)
- feat: added a telemetry toggle entry point in the settings panel's About → Privacy card
- feat: the GitHub Actions release workflow now supports injecting telemetry configuration via repository secrets
- fix: fixed auto-update-check failures — `SPUStandardUpdaterController` is now created via `exec_async` on the main thread, and the background check on startup is delayed 5 seconds to ensure the event loop is ready

## v2.0.18

- fix: the dashboard now shows a loading state during the permission check on startup, avoiding a flash of the permissions page
- feat: added a Shell Integration install step to the permission gate, fixing the issue where `.zshrc` wasn't auto-injected after a fresh DMG install; only actionable once accessibility permission is granted
- fix: `ec doctor` warning messages (bash/zsh dotfile check) now show the check item name, matching the error format
- fix: the `ec doctor` terminal integration check no longer prints a meaningless empty `Q_TERM=` line, showing the specific version number instead when there's a version mismatch

## v2.0.17

- feat: update version to 2.0.17 and add auto-update functionality

## v2.0.16

- Enhance dashboard components with new features

## v2.0.15

- Add "Check for Updates" functionality and improve UI elements

## v2.0.14

- Add "Check for Updates" functionality and improve UI elements

## v2.0.13

- Fix check for updates button not working

## v2.0.12

- Fix check for updates button not working

## v2.0.11

- Fix check for updates button not working

## v2.0.10

- Fix check for updates button not working (now triggers Sparkle native update UI)
- Fix dashboard accent color not updating when macOS system accent color changes
- Add changelog support for Sparkle update notifications

## v2.0.9

- Add "Check for Updates" button in the About section of the dashboard
- Enhance DMG background image generation

## v2.0.8

- Add window close button to the dashboard

## v2.0.7

- Fix permission gate readiness state detection

## v2.0.6

- Add permission management with accessibility permission prompts on first launch
- Add settings layout with sidebar navigation

## v2.0.5

- Add launch at login setting
- Initial dashboard settings panel

## v2.0.4

- Add shell history integration settings (merge shells, Ctrl-R toggle, custom history command)

## v2.0.3

- Add fuzzy search and sort method settings

## v2.0.2

- Add font family and font size settings for the autocomplete popup

## v2.0.1

- Initial release of Easy Complete
- IDE-style inline terminal autocomplete via native overlay window
- macOS input method for cursor tracking in Ghostty, Kitty, WezTerm, Zed, Alacritty
