# AGENTS.md

Guidance for coding agents working in this repository.

## Project Overview

`Easy Complete` is a macOS terminal autocomplete app — a fork of the Amazon Q Developer CLI. It provides IDE-style inline completions in the terminal via a native overlay window. Key identifiers:

- **App bundle ID**: `dev.emmmm.easy-complete`
- **IME bundle ID**: `dev.emmmm.easy-complete.inputmethod`
- **CLI binary**: `ec`
- **PTY binary**: `ecterm`
- **Desktop binary**: `easy-complete`

## Build & Run

### Rust

```bash
# Build all release binaries
cargo build --release -p fig_desktop -p figterm -p ec_cli -p fig_input_method

# Run a specific crate in dev mode
cargo run --bin ec -- <subcommand>
cargo run --bin easy-complete

# Lint (CI enforces -D warnings)
cargo clippy --locked --workspace --all-targets --color always -- -D warnings

# Format Rust and TypeScript (the autofix.ci workflow runs this on every PR)
pnpm format

# Test a specific crate
cargo test -p <crate_name>

# Test a single test by name
cargo test -p <crate_name> <test_name>
```

### TypeScript

```bash
# Build all packages
pnpm turbo build --filter="./packages/*"

# Dev watch mode for the autocomplete UI (port 3124) and the dashboard (port 3125)
pnpm dev:autocomplete
pnpm -C packages/dashboard-app dev

# Lint and format-check all packages (biome; proto uses buf)
pnpm lint
pnpm lint:fix

# Run tests (Vitest)
pnpm exec vitest run   # single run (non-interactive / CI)
pnpm test              # watch mode
pnpm test:ci           # with coverage
```

TypeScript is linted and formatted with biome. The root `biome.json` covers `api-bindings`, `api-bindings-wrappers`, `autocomplete-app`, `autocomplete-parser`, `dashboard-app`, `shared` and `shell-parser`; `packages/autocomplete-specs` has its own `biome.json` (formatter only). The forked Fig libraries are not linted.

`build` and `lint` run through Turborepo and are cached by input hash (`turbo.json`): an unchanged package is restored from `.turbo/cache` instead of rebuilt or relinted. `lint` depends on the upstream packages' `build`, so it works on a fresh checkout. CI restores the cache that pushes to `main` save. Use `pnpm turbo build --force` to bypass it.

### Full Install (macOS)

```bash
./scripts/install.sh    # builds Rust + TS, assembles .app, installs to /Applications
./scripts/uninstall.sh  # complete removal
```

### Release

```bash
# Bump the version in Cargo.toml, the TS packages and website/src/seo.tsx, then follow the printed steps
./scripts/bump-version.sh <version>   # e.g. ./scripts/bump-version.sh 2.9.0
```

The script also refreshes `Cargo.lock` and regenerates `THIRD_PARTY_NOTICES.txt`. CI checks that file with `pnpm licenses:check` whenever a lockfile or manifest changes, so run `pnpm licenses:generate` after changing dependencies. The script then prints the exact next steps:

1. In both `CHANGELOG.md` (English) and `CHANGELOG.zh-CN.md` (Chinese), rename `## Unreleased` to `## v<version> - YYYY-MM-DD`, dated the day the tag is pushed, and tidy its lines. Stable releases only (see the prerelease note below)
2. On a `chore/release-<version>` branch: `git add -A && git commit -m "chore: bump version to v<version>"`
3. Push the branch and open a pull request. `main` is protected, so the bump cannot be pushed to it directly
4. Merge the pull request once CI passes
5. Tag the merge commit on `main`: `git switch main && git pull --ff-only && git tag v<version> && git push origin v<version>`

Never tag a `chore/release-*` bump branch before it merges: the tag would point at a commit that is not on `main`, and CI may still reject it (`v2.8.0-beta.6` was tagged on a commit whose lockfile CI later rejected). `release.yml` also fails at once when the tag does not match the `[workspace.package]` version in `Cargo.toml`, so a tag pushed before the bump merges never builds.

Small changes merge to `main` and ship in the next beta. A large or risky change is tested as a beta built from its own pull request branch first, and merges to `main` only after that beta checks out, so `main` never holds a large unverified change:

1. Merge `origin/main` into the feature branch, so the beta also carries everything already on `main`
2. Add the change's lines under `## Unreleased` in both changelogs: the beta's notes come from there
3. Run `./scripts/bump-version.sh <next beta>` on the feature branch and commit `chore: bump version to v<version>` there. The number continues the shared beta sequence, so the next beta from `main` takes the one after it
4. Push and wait for the pull request's CI to pass, then tag that branch's HEAD: `git tag v<version> <sha> && git push origin v<version>`
5. If the beta holds up, merge the pull request. If not, fix on the branch and ship another beta from it

Until it merges, the next beta built from `main` leaves the change out again, so beta users lose it. Merge or drop the change before tagging another beta from `main`, or say so in that beta's notes.

Prereleases use `X.Y.Z-alpha|beta|rc[.N]` tags. They publish as GitHub prereleases (no Homebrew tap update), and every tag also refreshes the `appcast.xml` on the rolling `beta-feed` release, which users who enable `app.betaUpdates` read. Sparkle's version comparator stops at the first `-`, so `CFBundleVersion` / `sparkle:version` drop the separators (`2.4.0-beta.1` → `2.4.0beta1`, via `scripts/sparkle-version.sh`); `CFBundleShortVersionString` keeps the tag form.

Signing, notarization, the Sparkle appcast and deltas, the required GitHub secrets and the local commands for each step are documented in [docs/release-updates.md](docs/release-updates.md). Read it before touching `release.yml` or the `scripts/*sparkle*`, `sign-macos-app.sh`, `notarize-dmg.sh` and `make-dmg.sh` scripts.

Prereleases follow the same steps without the CHANGELOG change: they get no CHANGELOG section and leave `## Unreleased` as it is. The release workflow uses the current `## Unreleased` entries of both changelogs as their GitHub release body and Sparkle notes, and when the stable version ships, `## Unreleased` becomes its `## vX.Y.Z` entry. Do not mention the beta line in it.

### Changelog

Every user-facing change gets a line under `## Unreleased` at the top of both `CHANGELOG.md` and `CHANGELOG.zh-CN.md`, added in the pull request that makes the change, or by the maintainer when merging an outside contribution (contributors are asked not to edit the changelog). Create the heading above the latest version if it is missing. Use the existing prefixes (`new:`, `change:`, `fix:`, `docs:` and `新增：`, `变更：`, `修复：`, `文档：`), keep lines short and user-facing, and credit outside contributors with the PR number and `thanks @user`. Internal changes such as CI, refactors and tests get no line.

## Architecture

### Multi-Process Design

Three cooperating native processes communicate via Unix domain sockets (protobuf messages):

1. **`easy-complete`** (`fig_desktop`) — Native desktop app. Owns the autocomplete overlay window and settings dashboard, both rendered as React apps inside `wry` WebViews. Handles system tray, window management, and the JS↔Rust bridge via `fig_desktop_api`.

2. **`ecterm`** (`figterm`) — Pseudoterminal that sits between the user's shell and their terminal emulator. Intercepts keystrokes and the shell edit buffer to drive autocomplete. Built on a vendored fork of `alacritty_terminal`.

3. **`ec`** (`ec_cli`) — CLI entry point. Subcommands listed in `ec --help`: `settings`, `uninstall`, `update`, `diagnostic`, `issue`, `doctor`, `debug`, `launch`, `quit`, `restart`, `integrations`, `telemetry`, `version`. Hidden ones used by the shell integration and tooling: `init`, `hook`, `internal`, `completion`.

### IPC

- **Local IPC**: `fig_ipc` — Unix sockets, typed via Protobuf (`proto/` → `fig_proto`)
- **Session IPC**: `fig_remote_ipc` — the Unix socket (`$TMPDIR/ecrun/remote.sock`) every `ecterm` session connects to. Despite the name it is local; session connects and disconnects here drive the overlay lifecycle
- Protobuf `.proto` files live in `proto/`; generated Rust types in `fig_proto`; generated TS types in `packages/api-bindings`

### Shell Integration

`fig_integrations` and `fig_install` inject hooks into shell rc files (`.zshrc`, `.bashrc`, fish config). The `pre` block `exec`s `ecterm`, which starts the real shell on a new PTY. The `post` block wraps the prompt in `OSC 697` escape sequences (`StartPrompt`, `EndPrompt`, `NewCmd`) and, on each prompt, reports shell state the same way (`Dir=`, `PID=`, `ExitCode=`, …), plus `PreExec` before a command runs. The hooks never report keystrokes or the edit buffer: `figterm` parses these sequences in the PTY output with its `alacritty_terminal` fork and reads the edit buffer off its own copy of the screen, from the `NewCmd` cursor onward (`Term::get_current_buffer`). See [docs/how-it-works.md](docs/how-it-works.md).

`ec init` stands down entirely when the desktop app is not running (`suppress_without_desktop_app`), so VS Code Terminal Suggest, Otty and friends keep their own completions. This is a point-in-time decision made when the shell starts: a terminal opened while the app is down remains uninstrumented for that session. After launching Easy Complete, open a new terminal to enable its completions.

### macOS Input Method (IME)

`fig_input_method` is an IMKit helper app (`EasyCompleteInputMethod.app`) bundled inside the main `.app` at `Contents/Helpers/`. It enables cursor position tracking in terminals that bypass the standard PTY path (Alacritty, Kitty, Nova, WezTerm, JetBrains IDEs, Zed, Rio, Ghostty, Otty, Herdr; see `Terminal::supports_macos_input_method`).

- The IME self-registers with TIS on startup via `TISRegisterInputSource` (requires NSApplication context)
- Integration install/uninstall is managed via `ec integrations install input-method`
- Enabled state is stored in SQLite: `~/Library/Application Support/easy-complete/data.sqlite3`, table `state`, key `input-method=dev.emmmm.easy-complete.inputmethod.enabled`

### WebView UI

The autocomplete overlay and dashboard are React + Tailwind apps in `packages/autocomplete-app` and `packages/dashboard-app`. In production they are served from `Contents/Resources/{autocomplete,dashboard}/`. In dev, Vite serves them on localhost and `fig_desktop` connects to that instead. Both are served over the `ecresource://localhost` custom protocol (`fig_desktop/src/protocol/resource.rs`), which falls back to `index.html` for extension-less paths so SPA routes like `/about` work.

WebView↔native API requests are isolated per window in `validate_window_request` (`fig_desktop/src/request/mod.rs`): `RunProcessRequest`, `InsertTextRequest`, and read-only filesystem calls are restricted to `AUTOCOMPLETE_ID`; `InstallRequest`, onboarding, external URLs, and update checks are restricted to `DASHBOARD_ID`; `WriteFileRequest`, `CreateDirectoryRequest`, and `HistoryQueryRequest` are denied for all windows.

### WebView Lifecycle

Neither webview is built at startup. `AutocompleteLifecycle` in `fig_desktop/src/webview/mod.rs` creates and releases them on demand:

- **Autocomplete** is built when a `figterm` session connects (`RemoteHookHandler::sessions_changed`) and released after the last session disconnects. Window events that need a live window (`Show`, `Devtools`) rebuild it on the spot.
- **Dashboard** is built on `Show`/`Devtools` and fully released on close (`WindowEvent::Close`, distinct from `Hide`), so closing the settings window reclaims its memory.

Because a rebuilt overlay starts blank, native window events are deferred until the app posts `__ec_autocomplete_mounted__` over the IPC bridge, then replayed in order. A 5s timeout drains the queue if that signal never arrives. Two more IPC signals feed startup telemetry: `__ec_autocomplete_ready__` (first suggestions rendered) and `__ec_autocomplete_specs_ready__` (spec preload finished).

Relevant settings:

| Key                                          | Default | Effect                                                                          |
| -------------------------------------------- | ------- | ------------------------------------------------------------------------------- |
| `autocomplete.keepReady`                     | `false` | Keep the overlay loaded with no terminals connected — faster first suggestion, more memory |
| `developer.autocomplete.releaseDelaySeconds` | `600`   | Idle delay before releasing the overlay, clamped to 1s–24h. Debug only; low values cause constant rebuilds |
| `dashboard.language`                         | unset   | Dashboard UI language: `system`, `en`, or `zh-CN`                                |
| `app.silentLaunch`                           | `false` | Start without opening the dashboard, same as `--no-dashboard`. A `ec://` deep link naming a page overrides it |
| `app.betaUpdates`                            | `false` | Check the rolling `beta-feed` appcast instead of `releases/latest`, so prerelease builds are offered |

### Website Tailwind CSS

The product website under `website/src` uses Tailwind CSS v4. When editing it:

- Prefer canonical utilities and do not leave `suggestCanonicalClasses` warnings in edited files.
- Use the spacing scale for exact equivalents: `py-3.5` instead of `py-[14px]`, `gap-6.5` instead of `gap-[26px]`, and `max-w-310` instead of `max-w-[1240px]`.
- Use Tailwind v4 CSS-variable shorthand: `bg-(--accent)`, `text-(--accent)`, `border-(--accent-line)`, and `font-(--font-display)` instead of `[var(...)]` forms.
- Prefer exact named utilities such as `rounded-md`, `rounded-xl`, and `tracking-wider`.
- Use arbitrary values only when no canonical utility expresses the design, such as a custom `11px` radius or a complex shadow.
- Before finishing website changes, clear Tailwind CSS IntelliSense canonical-class warnings in touched files and run `cd website && pnpm build`.

### Bundled Specs

Completion specs are **bundled into the `.app` at build time**, not fetched at runtime. `scripts/sync-bundled-specs.mjs` assembles them into `build/specs/`, which `build-app.sh` copies to `Contents/Resources/specs/`. `build/specs/` is build output and git-ignored: `build-app.sh` regenerates it on every build and CI on every pull request. At runtime the `spec://localhost/<name>.js` custom protocol (`fig_desktop/src/protocol/spec.rs`) reads these local files only — there is **no network fallback**; commands absent from the bundle fall back to local `--help` parsing (see below).

**Source.** The specs live in this repository under `packages/autocomplete-specs` (TypeScript in `src/`, icons in `icons/`, remote images specs reference cached in `icons/remote/`). They were forked from [withfig/autocomplete](https://github.com/withfig/autocomplete) and maintained in [chen86860/autocomplete-specs](https://github.com/chen86860/autocomplete-specs) until its 3.1.3 release, which moved here without its git history. `scripts/sync-bundled-specs.mjs` builds that package (`pnpm --filter @easy-complete/autocomplete-specs... build`), copies `build/*.js` and the referenced `icons/*.png` into `build/specs`, then derives `index.json` from the bundled file tree.

**Changing a spec.** Edit `packages/autocomplete-specs/src` and commit only that: the bundle is not committed. Inside the package, `pnpm dev` rebuilds on save and points the running app at its `build/` through `ec settings`; `pnpm create-spec <name>` scaffolds a new spec. `pnpm build` in the package clears `build/`, compiles and smoke-tests every spec, and `pnpm lint` runs biome, `tsc` and `check-spec-commands` (the commands a spec runs must be read-only and not reach the network; `// spec-check-allow` marks a reviewed exception); CI runs both through the workspace `build` and `lint`, then builds the bundle.

**Commands without a spec.** When no spec is found for a command, `loadSubcommandCached` falls back to `ec internal help-spec <command> [subcommand…]` (`crates/ec_cli/src/cli/internal/help_spec/`), which runs the command's `--help` and prints a Fig spec, or `null`. It only runs Mach-O/ELF executables and python/node/ruby scripts outside the system folders (`/usr/bin`, `/bin`…), with no stdin and a 2 s timeout, and caches the result in `~/Library/Caches/easy-complete/help-specs/` per executable path, size and mtime. Subcommands are read lazily, three levels deep. History parsing never triggers it; `autocomplete.helpFallback` (default `true`) and `autocomplete.disableForCommands` turn it off. Parser fixtures live in `help_spec/fixtures/`.

**Trying a line.** `pnpm complete "git che"` prints the suggestions for a line, computed by the real parser and suggestion code in Node against `build/specs` (`--cwd <dir>`, `--json`). It builds the workspace packages it imports first, runs generators in your shell's environment, reads your settings file, and uses the `ec` built in `target/` (or `EC_BINARY`) for the `--help` fallback. Source: `packages/autocomplete-app/scripts/complete.ts`.

**Remote icons.** Specs may point an `icon` at a URL. `scripts/localize-spec-icons.mjs` rewrites each such literal to `spec://localhost/icons/remote/<hash>.<ext>`, where the hash is derived from the URL, and copies the file from `packages/autocomplete-specs/icons/remote/`. So a build is offline. A URL with no file there is downloaded once, saved there, and reported as a file to commit; one that cannot be downloaded falls back to the generic box icon.

**Versioned specs.** A CLI whose commands differ across versions gets a directory instead of a single file: `src/pnpm/` holds `10.0.0.ts`, `11.0.0.ts`, `12.0.0.ts` and an `index.ts` that calls `createVersionedSpec("pnpm", [...])` (`packages/autocomplete-helpers/src/versions.ts`). At runtime the parser asks the installed CLI for its version (the spec's `getVersionCommand`, else `<cli> --version`, cached per CLI) and loads the newest file not newer than it. A CLI older than every file gets the oldest one, and an unknown version gets the newest. Add a version by adding its file and listing it in `index.ts`.

There is no spec for the AWS CLI or the Azure CLI. Their specs (`aws`, 419 files, and `az`, 230 files) made up 62% of the spec sources and were never bundled, because they are large and most users never trigger them. They were removed from the repository in November 2026; `git log -- packages/autocomplete-specs/src/aws.ts` finds the last commit that had them. `gcloud` is bundled and accounts for about 14 MB of the bundle.

**Our own CLI (`ec`).** The spec sources only cover third-party CLIs, so `build/specs/ec.js` is generated from clap by `scripts/generate-ec-spec.mjs`: it runs `ec completion fig` (clap_complete_fig), strips the TS type annotation, writes `ec.js`, and adds `ec` to `index.json`. Never hand-edit `build/specs/ec.js` — regenerate it. `sync-bundled-specs.mjs` calls it at the end of every sync (the sync wipes `build/specs` first) unless `EC_SPEC_SKIP=1`; `build-app.sh` syncs with that set and then runs it with `EC_BINARY=${TARGET_DIR}/ec` so the bundled spec always matches the binary being shipped. Standalone: `EC_BINARY=target/dist/ec node scripts/generate-ec-spec.mjs`; with no `EC_BINARY` it picks `target/{dist,release,debug}/ec` or falls back to `cargo run`. `EC_SPEC_SKIP=1` opts out.

## Key Crates

| Crate              | Role                                                             |
| ------------------ | ---------------------------------------------------------------- |
| `fig_desktop`      | Native app host: windowing (`tao`), WebView (`wry`), system tray |
| `figterm`          | PTY interceptor, shell edit buffer tracking                      |
| `ec_cli`           | CLI binary, all `ec` subcommands                                 |
| `fig_input_method` | macOS IMKit input method helper                                  |
| `fig_integrations` | Shell/terminal/editor integration install logic                  |
| `fig_desktop_api`  | Request/response handlers for WebView↔native bridge             |
| `fig_ipc`          | Unix socket IPC primitives                                       |
| `fig_proto`        | Generated Protobuf message types                                 |
| `fig_settings`     | Settings (`settings.json`) and state (`data.sqlite3`) persistence |
| `fig_util`         | Shared constants, directory paths, system info, terminal detection |
| `fig_os_shim`      | Injectable env, filesystem and process info, faked in tests      |
| `fig_remote_ipc`   | Session socket between `ecterm` and the desktop app              |
| `fig_install`      | Install and uninstall of the app's components                     |
| `fig_telemetry`    | PostHog events, on by default (`telemetry.enabled`); a fresh install holds them in the on-disk queue until setup has shown the toggle. The only HTTP client |
| `fig_diagnostic`, `fig_log` | `ec diagnostic` report and logging setup                |
| `macos-utils`      | macOS Accessibility API, NSWorkspace, AppKit ObjC2 bindings      |
| `alacritty_terminal`, `shell-color` | Vendored terminal emulation and shell color parsing |
| `clap_complete_fig` | Fig spec generator for clap, behind `ec completion fig`. Forked: clap removed it upstream in January 2025 |

## Key TypeScript Packages

| Package                 | Role                                   |
| ----------------------- | -------------------------------------- |
| `autocomplete-app`      | Autocomplete overlay React UI          |
| `dashboard-app`         | Settings/onboarding React UI           |
| `autocomplete-parser`   | CLI spec parser, suggestion generation |
| `shell-parser`          | Shell command-line tokenizer           |
| `api-bindings`          | Generated TS Protobuf IPC bindings     |
| `api-bindings-wrappers` | Ergonomic wrappers over `api-bindings` |
| `autocomplete-specs`    | Completion spec sources (`@easy-complete/autocomplete-specs`), bundled into `build/specs` |
| `autocomplete-tools`    | Spec build CLI: `compile`, `dev`, `create-spec` |
| `shared`, `fuzzysort`, `types`, `tsconfig` | Shared utilities, vendored fuzzy matcher, global types, base tsconfig |
| `autocomplete-helpers`, `autocomplete-shared`, `autocomplete-generators`, `autocomplete-types` | Fig spec libraries and types, forked from [withfig/autocomplete-tools](https://github.com/withfig/autocomplete-tools); they keep their `@fig/*` / `@withfig/*` names so spec imports are unchanged |

## Toolchain Versions

- Rust: `1.97.0` (pinned in `rust-toolchain.toml`), edition 2024
- Node: `>=24.15.0 <25`
- pnpm: `11.14.0` (pinned in `packageManager`)
- biome for TypeScript lint and format; rustfmt and clippy for Rust
- Turborepo handles the TypeScript build graph

## macOS-Specific Notes

- The `.app` bundle lives at `/Applications/Easy Complete.app`; `scripts/build-app.sh` assembles it under `build/`
- Minimum system: macOS 13 (`MACOSX_DEPLOYMENT_TARGET`, set in `build-app.sh` and both workflows, becomes `LSMinimumSystemVersion`). `MIN_MACOS` in `release.yml` writes the matching `depends_on macos:` into the Homebrew cask on each stable release; change the two together
- Launch at login: `SMAppService.mainAppService`. A `~/Library/LaunchAgents/dev.emmmm.easy-complete.plist` left by old versions is removed on launch
- IME symlink target: `~/Library/Input Methods/EasyCompleteInputMethod.app`
- HIToolbox prefs (`com.apple.HIToolbox`) must include the IME bundle ID for Ghostty/Kitty cursor following to work
- `TISCreateInputSourceList` returns NULL when called without NSApplication; always call TIS APIs via `run_on_main` or from within the IME process itself

## Engineering Checklist (Common Pitfalls)

Before opening a PR that touches the parser, spec loader, `help_spec`, caching, or WebView/native bridge, verify these invariants:

- **Trace recursive calls and upstream caches.** `parseArgumentsCached` recurses on `loadSpec` targets (e.g., `docker compose` → `docker-compose`) and short-circuits on `parseArgumentsCache` before reaching `loadSubcommandCached`. Any top-level command filter must check `startIndex === 0 && !specLocations` and run before the parser-cache return.
- **Invalidate both disk and WebView in-memory caches.** Deleting files under `~/Library/Caches/easy-complete/` is not enough while the autocomplete WebView is alive (`specCache`, `misses`, parser caches stay warm). Broadcast the existing `"clear-cache"` event to `AUTOCOMPLETE_ID` whenever disk caches are cleared.
- **Keep fail-open vs. fail-closed explicit.** Optional discovery helpers (command availability, shell function lookup) return `null` on timeout/error; never fold `null` into `false` via optional chaining (`functions?.has(name)`). Only reject when discovery succeeded affirmatively.
- **Apply execution safety checks to every spawned binary.** In `help_spec`, any shim manager (`mise`, `volta`, `asdf`, etc.) or resolved target must pass `Executable::inspect` + `is_safe()` + `!is_dispatcher(...)` before spawning — never execute an unvalidated `PATH` entry.
- **Clean up child process groups before joining pipes.** Spawned helpers use `.process_group(0)`; always kill the process group before `join()`ing stdout/stderr reader threads so a lingering descendant holding the pipe open cannot block indefinitely.
- **Respect POSIX `PATH` and filesystem semantics.** An empty `PATH` component means the current working directory (`.`), relative `PATH` entries require `cwd` in both scan arguments and cache keys, hardlinked shims keep their own pathname under `canonicalize()` (check `(dev, ino)`), and generic wrapper parsers must reject multi-argument `exec` lines so manager-specific resolvers still run.
