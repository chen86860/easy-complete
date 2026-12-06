<p align="center">
  <img src="./assets/logo.png" alt="Easy Complete" width="140px">
</p>

<h1 align="center">Easy Complete</h1>

<p align="center">
  <b>IDE-style inline autocomplete for your macOS terminal.</b><br/>
  An open-source, local-first, Fig-style completion engine for <code>zsh</code>, <code>bash</code> & <code>fish</code>.
</p>

<p align="center">
  <a href="https://github.com/chen86860/easy-complete/releases"><img alt="Release" src="https://img.shields.io/github/v/release/chen86860/easy-complete?color=brightgreen"></a>
  <a href="https://github.com/chen86860/easy-complete/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/chen86860/easy-complete/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <img alt="Platform" src="https://img.shields.io/badge/platform-macOS-lightgrey">
  <img alt="Built with Rust" src="https://img.shields.io/badge/built%20with-Rust-orange">
  <a href="#-license"><img alt="License" src="https://img.shields.io/github/license/chen86860/easy-complete?color=blue"></a>
  <a href="https://github.com/chen86860/easy-complete/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/chen86860/easy-complete?style=social"></a>
</p>

<p align="center">
  <a href="https://easy-complete.emmmm.dev">Website</a> ·
  <a href="https://github.com/chen86860/easy-complete/releases/latest">Download</a> ·
  <a href="./CHANGELOG.md">Changelog</a> ·
  <a href="./CONTRIBUTING.md">Contributing</a>
</p>

<p align="center">
  <b>English</b> · <a href="./README.zh-CN.md">简体中文</a>
</p>

**Easy Complete** brings structured command completions — subcommands, flags, arguments,
branches, scripts, and file paths — to your terminal in a native popup that follows your
cursor. Completions are computed locally on your Mac — no sign-in required, and **your
command history is never recorded or uploaded** (only a few specs, such as `npm`, query
package registries online for package names). Anonymous usage statistics also never include
command content and can be turned off with `ec telemetry disable`; see the
[Privacy page](https://easy-complete.emmmm.dev/privacy-policy) for details.

<p align="center">
  <img src="./.github/media/demo.webp" alt="Easy Complete autocomplete in action" width="820">
</p>

## ✨ Features

- **Hundreds of CLIs, ready out of the box** — completion specs for `git`, `docker`, `npm`,
  `pnpm`, `cargo`, `kubectl`, `gh`, and hundreds more are bundled with the app, with nothing
  to download or configure.
- **Learns unknown CLIs from `--help`** — for commands without a bundled spec, Easy Complete
  parses `--help` locally and caches the result per installed version.
- **Works where you already type** — standalone terminals, IDE terminals, tmux, and Zellij
  (see [Supported terminals](#supported-terminals)).
- **`zsh`, `bash`, and `fish`** — shell integration is installed and managed automatically.

## 📦 Getting started

### Requirements

- macOS 13 (Ventura) or later, Apple Silicon (the published DMG is arm64 only)
- `zsh`, `bash` or `fish`
- **Accessibility** permission, granted when the app first asks for it

### Install

**Homebrew (recommended)**

```bash
brew install chen86860/tap/easy-complete
```

**DMG**

[Download the latest DMG](https://github.com/chen86860/easy-complete/releases/latest/download/Easy-Complete-arm64.dmg)
and drag **Easy Complete.app** into `/Applications`.

### First launch

Open **Easy Complete**, follow the setup steps and grant the **Accessibility** permission
when asked. Then open a new terminal window and type `git ` to try it.

## 🚀 Usage

Start typing in any supported terminal — suggestions appear inline.

### Keyboard shortcuts

| Key         | Action                                                           |
| ----------- | ---------------------------------------------------------------- |
| `↑` / `↓`   | Move through suggestions (also `⇧⇥`, `⌃P` / `⌃N`)                |
| `↩` (Enter) | Accept the highlighted suggestion                                |
| `⇥` (Tab)   | Insert the prefix all suggestions share, or move to the next one |
| `Esc`       | Dismiss the popup                                                |

### Settings and CLI

Settings live in the **Easy Complete menu bar icon**. Useful CLI commands:

```bash
ec doctor                              # diagnose common problems
ec diagnostic                          # print environment / integration status
ec integrations install input-method   # (re)register the macOS input method
ec settings list                       # view settings
ec settings <key> <value>              # change a setting
```

### Supported terminals

| How it connects | Terminals |
| --- | --- |
| Works out of the box | [iTerm2](https://iterm2.com/), [Apple Terminal](https://support.apple.com/guide/terminal/welcome/mac), [VS Code](https://code.visualstudio.com/) and editors built on it ([Cursor](https://cursor.com/), Windsurf, Trae, [Kiro](https://kiro.dev/)), [ChatGPT (Codex)](https://openai.com/codex/), [Orca](https://orca.dev/), [Antigravity IDE](https://antigravity.google/) |
| Needs the bundled input method | [Ghostty](https://ghostty.org/), [Kitty](https://sw.kovidgoyal.net/kitty/), [WezTerm](https://wezterm.org/), [Zed](https://zed.dev/), [Alacritty](https://alacritty.org/), [Otty](https://otty.sh/), [Herdr](https://herdr.dev/), [JetBrains IDEs](https://www.jetbrains.com/) |
| Multiplexers | [tmux](https://github.com/tmux/tmux), [Zellij](https://zellij.dev/) (including resurrected sessions) |

**Why do some terminals need an input method?** Terminals such as Ghostty, Kitty and
WezTerm do not tell other apps where the cursor is, so the popup would not know where to
appear. Easy Complete ships a small macOS input method that does one thing: report the
cursor position. If setup finds one of these terminals on your Mac, it offers to turn the
input method on.

## 🛟 Help

### Completions do not appear

This is almost always a missing **Accessibility** permission, which Easy Complete needs to
place the popup next to your terminal cursor. Approve **Easy Complete** in:

> System Settings → Privacy & Security → Accessibility

Run `ec doctor` to check, or bring the system prompt back with
`ec debug prompt-accessibility`. Terminal windows that were already open before Easy
Complete started are not covered either: open a new one.

See the [docs](https://easy-complete.emmmm.dev/docs) for more troubleshooting.

### Get support

- **Questions and ideas** — ask in [GitHub Discussions](https://github.com/chen86860/easy-complete/discussions).
- **Bugs** — run `ec issue`, or open an [issue](https://github.com/chen86860/easy-complete/issues/new/choose).
- **Security issues** — follow [SECURITY.md](./SECURITY.md) instead of filing a public issue.

### Uninstall

```bash
ec uninstall
```

This removes everything Easy Complete installed: shell and terminal integrations, CLI tools,
the input method (Easy Complete's own input source only), login item, preferences,
Accessibility permission, caches, application data, Homebrew cask (v2.9.0+), and the app
itself. Run `exec $SHELL` afterwards. (On v2.8.0 or earlier, also run
`brew uninstall --zap --cask chen86860/tap/easy-complete` if installed via Homebrew.)

## 🤔 Why Easy Complete?

Fig shut down on September 1, 2024, and its autocomplete moved into Amazon Q Developer CLI,
which requires an AWS sign-in. Easy Complete keeps only the completion part, as an
open-source app that runs on your Mac:

- **No account** — install it and start typing.
- **Focused on completion** — strips out Amazon Q's sign-in and cloud AI features, keeping
  only fast, local autocomplete. A few specs (such as `npm`) look up package names online;
  see the [Privacy page](https://easy-complete.emmmm.dev/privacy-policy) for details.
- **Built on Fig's specs** — completions start from Fig's MIT-licensed spec collection (see
  [Acknowledgements](#-acknowledgements)).

## 🤝 Contributing

Issues and pull requests are welcome. [CONTRIBUTING.md](./CONTRIBUTING.md) has the full guide.

- **Report a bug** — `ec issue` opens a pre-filled report with your diagnostics attached,
  or use the [issue templates](https://github.com/chen86860/easy-complete/issues/new/choose).
  Please include `ec doctor` output.
- **Add or fix a CLI's completions** — completion specs are TypeScript files in
  [`packages/autocomplete-specs/src`](./packages/autocomplete-specs/src), one per CLI. Its
  [README](./packages/autocomplete-specs/README.md) covers creating a spec, live reload
  while you edit, and shipping the change.
- **Before opening a PR** — make sure `cargo clippy --locked --workspace --all-targets -- -D warnings`,
  `pnpm lint` and `pnpm test` pass. You don't need to format by hand: a bot formats every
  pull request and commits the result (`pnpm format` does the same locally). Commits follow
  [Conventional Commits](https://www.conventionalcommits.org/).
- **Security issues** — follow [SECURITY.md](./SECURITY.md) instead of filing a public issue.
- **Accessibility barriers** — [ACCESSIBILITY.md](./ACCESSIBILITY.md) lists known limitations
  and how to report one.

### Development

Easy Complete is three cooperating processes: the desktop app (`easy-complete`, overlay and
settings UI), a pseudoterminal (`ecterm`) that reads the shell edit buffer, and the `ec`
CLI. They talk over Unix sockets using Protobuf. [How it works](./docs/how-it-works.md)
follows one keystroke through all of them.

[AGENTS.md](./AGENTS.md) is the full architecture and contributor guide: toolchain, crate
map, IPC, build and test commands, bundled specs and the release process.

To build and install from source:

```bash
git clone https://github.com/chen86860/easy-complete.git
cd easy-complete
./scripts/install.sh    # builds, installs to /Applications, sets up shell integration
exec $SHELL
pnpm dev:autocomplete   # optional: watch the autocomplete UI (port 3124)
```

## 📜 License

Licensed under the MIT License. Easy Complete is based on the upstream Amazon Q
Developer CLI; its original copyright notice is retained in [LICENSE](./LICENSE).
Third-party copyright and license terms are collected in
[THIRD_PARTY_NOTICES.txt](./THIRD_PARTY_NOTICES.txt).

The license covers the code, not the Easy Complete name, logo, or icon. Forks
must ship under a new name and icon; see [TRADEMARKS.md](./TRADEMARKS.md).

## 🙏 Acknowledgements

The completion specs started from [withfig/autocomplete](https://github.com/withfig/autocomplete),
and the spec libraries and build CLI from
[withfig/autocomplete-tools](https://github.com/withfig/autocomplete-tools), both by Fig
and their contributors under the MIT License. Thanks to everyone who wrote and maintained
them.
