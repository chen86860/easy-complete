<p align="center">
  <img src="./assets/logo.png" alt="Easy Complete" width="140px">
</p>

<h1 align="center">Easy Complete</h1>

<p align="center">
  <b>为 macOS 终端打造的 IDE 风格行内自动补全。</b><br/>
  一款开源、本地优先、Fig 风格的命令行补全引擎，支持 <code>zsh</code>、<code>bash</code> 与 <code>fish</code>。
</p>

<p align="center">
  <a href="https://github.com/chen86860/easy-complete/releases"><img alt="Release" src="https://img.shields.io/github/v/release/chen86860/easy-complete?color=brightgreen"></a>
  <a href="https://github.com/chen86860/easy-complete/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/chen86860/easy-complete/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <img alt="Platform" src="https://img.shields.io/badge/platform-macOS-lightgrey">
  <img alt="Built with Rust" src="https://img.shields.io/badge/built%20with-Rust-orange">
  <a href="#-许可证"><img alt="License" src="https://img.shields.io/github/license/chen86860/easy-complete?color=blue"></a>
  <a href="https://github.com/chen86860/easy-complete/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/chen86860/easy-complete?style=social"></a>
</p>

<p align="center">
  <a href="https://easy-complete.emmmm.dev">官网</a> ·
  <a href="https://github.com/chen86860/easy-complete/releases/latest">下载</a> ·
  <a href="./CHANGELOG.zh-CN.md">更新日志</a> ·
  <a href="./CONTRIBUTING.zh-CN.md">参与贡献</a>
</p>

<p align="center">
  <a href="./README.md">English</a> · <b>简体中文</b>
</p>

**Easy Complete** 以跟随终端光标的原生浮层，为你提供结构化的命令补全——子命令、选项、参数、
Git 分支、项目脚本与文件路径一目了然。补全在本机计算，无需账号，**不会记录或上传你的命令历史**
（仅少数如 `npm` 的 spec 会按需联网查询包名）。匿名使用统计同样绝不包含命令内容，可通过
`ec telemetry disable` 关闭；完整联网说明见[隐私页面](https://easy-complete.emmmm.dev/privacy-policy)。

<p align="center">
  <img src="./.github/media/demo.webp" alt="Easy Complete 自动补全效果" width="820">
</p>

## ✨ 功能特性

- **开箱即用，覆盖数百种 CLI** —— `git`、`docker`、`npm`、`pnpm`、`cargo`、`kubectl`、`gh` 等
  数百种命令行工具的补全都随应用内置，无需额外下载或配置。
- **自动从 `--help` 学习未知命令** —— 没有内置 spec 的 CLI，会在本地解析其 `--help` 输出并按
  安装版本缓存，立即可用。
- **兼容你正在用的终端** —— 独立终端、IDE 内置终端、tmux 与 Zellij 均可用
  （见[受支持的终端](#受支持的终端)）。
- **支持 `zsh`、`bash` 与 `fish`** —— Shell 集成由应用自动安装与维护。

## 📦 快速开始

### 系统要求

- macOS 13（Ventura）及以上，Apple Silicon（当前发布的 DMG 仅支持 arm64）
- `zsh`、`bash` 或 `fish`
- **辅助功能**权限，首次启动时按提示授予即可

### 安装

**Homebrew（推荐）**

```bash
brew install chen86860/tap/easy-complete
```

**DMG**

[下载最新版 DMG](https://github.com/chen86860/easy-complete/releases/latest/download/Easy-Complete-arm64.dmg)，
把 **Easy Complete.app** 拖到 `/Applications`。

### 首次启动

打开 **Easy Complete**，按引导完成设置并授予**辅助功能**权限，然后新开一个终端窗口，输入
`git ` 试试。

## 🚀 使用

在任意受支持的终端里直接输入，建议会实时出现在行内。

### 快捷键

| 按键        | 操作                                             |
| ----------- | ------------------------------------------------ |
| `↑` / `↓`   | 在建议间移动（也可用 `⇧⇥`、`⌃P` / `⌃N`）         |
| `↩`（回车） | 采用高亮的建议                                   |
| `⇥` (Tab)   | 补全所有建议共有的前缀；没有共同前缀时移到下一项 |
| `Esc`       | 关闭补全浮层                                     |

### 设置与 CLI

设置入口在**菜单栏的 Easy Complete 图标**。常用 CLI 命令：

```bash
ec doctor                              # 诊断常见问题
ec diagnostic                          # 打印环境 / 集成状态
ec integrations install input-method   # （重新）注册 macOS 输入法
ec settings list                       # 查看设置
ec settings <key> <value>              # 修改某项设置
```

### 受支持的终端

| 接入方式 | 终端 |
| --- | --- |
| 开箱即用 | [iTerm2](https://iterm2.com/)、[Apple Terminal](https://support.apple.com/zh-cn/guide/terminal/welcome/mac)、[VS Code](https://code.visualstudio.com/) 及基于它的编辑器（[Cursor](https://cursor.com/)、Windsurf、Trae、[Kiro](https://kiro.dev/)）、[ChatGPT（Codex）](https://openai.com/codex/)、[Orca](https://orca.dev/)、[Antigravity IDE](https://antigravity.google/) |
| 需要启用内置输入法 | [Ghostty](https://ghostty.org/)、[Kitty](https://sw.kovidgoyal.net/kitty/)、[WezTerm](https://wezterm.org/)、[Zed](https://zed.dev/)、[Alacritty](https://alacritty.org/)、[Otty](https://otty.sh/)、[Herdr](https://herdr.dev/)、[JetBrains 系列 IDE](https://www.jetbrains.com/) |
| 终端复用器 | [tmux](https://github.com/tmux/tmux)、[Zellij](https://zellij.dev/)（含恢复的会话） |

**为什么有些终端需要输入法？** Ghostty、Kitty、WezTerm 这类终端不会把光标的位置告诉其他
程序，补全浮层就不知道该出现在哪里。Easy Complete 自带一个 macOS 输入法，它只做一件事：
报告光标位置。首次设置时，如果检测到你装有这类终端，会提示你启用它。

## 🛟 帮助

### 补全没有出现

几乎都是**辅助功能**权限没有授予。Easy Complete 需要它才能把浮层定位到终端光标旁。请在以下
位置勾选 **Easy Complete**：

> 系统设置 → 隐私与安全性 → 辅助功能

可以用 `ec doctor` 检查，或用 `ec debug prompt-accessibility` 重新弹出授权窗口。另外，在
启动 Easy Complete 之前就已打开的终端窗口不会生效，新开一个即可。

更多排查方法见[文档](https://easy-complete.emmmm.dev/docs)。

### 获取支持

- **提问与建议** —— 到 [GitHub Discussions](https://github.com/chen86860/easy-complete/discussions) 发帖。
- **反馈 Bug** —— 运行 `ec issue`，或直接[提交 Issue](https://github.com/chen86860/easy-complete/issues/new/choose)。
- **安全问题** —— 请按 [SECURITY.md](./SECURITY.md) 的流程反馈，不要提交公开 Issue。

### 卸载

```bash
ec uninstall
```

它会移除 Easy Complete 安装的全部内容：Shell 与终端集成、命令行工具、输入法（只移除 Easy
Complete 自己的输入源）、登录项、偏好设置、辅助功能权限、缓存和应用数据、Homebrew cask
（v2.9.0+），最后删除应用本身。完成后运行 `exec $SHELL`。（v2.8.0 及更早版本若通过 Homebrew
安装，需再执行 `brew uninstall --zap --cask chen86860/tap/easy-complete`。）

## 🤔 为什么选择 Easy Complete？

Fig 已于 2024 年 9 月 1 日停止服务，它的自动补全并入了需要登录 AWS 账号的 Amazon Q Developer
CLI。Easy Complete 只保留补全这一部分，做成一款在你的 Mac 本机运行的开源应用：

- **无需账号** —— 装好就能用。
- **专注补全** —— 去掉了 Amazon Q 的账号体系与云端 AI 功能，只保留轻快的本地补全体验。少数
  spec（如 `npm`）会按需联网查询包名，详见[隐私页面](https://easy-complete.emmmm.dev/privacy-policy)。
- **沿用 Fig 的 spec** —— 补全规则来自 Fig 以 MIT 许可证发布的 spec 集合（见[致谢](#-致谢)）。

## 🤝 参与贡献

欢迎提交 Issue 和 Pull Request。完整指南见 [CONTRIBUTING.zh-CN.md](./CONTRIBUTING.zh-CN.md)。

- **反馈问题** —— 运行 `ec issue` 会打开已附带诊断信息的 Issue 表单，也可以直接使用
  [Issue 模板](https://github.com/chen86860/easy-complete/issues/new/choose)。请附上 `ec doctor` 的输出。
- **新增或修正某个 CLI 的补全** —— 补全规则是
  [`packages/autocomplete-specs/src`](./packages/autocomplete-specs/src) 下的 TypeScript 文件，
  每个 CLI 一个。新建 spec、边改边在应用里生效，以及如何随应用发布，见该目录的
  [README](./packages/autocomplete-specs/README.md)。
- **提 PR 之前** —— 确认 `cargo clippy --locked --workspace --all-targets -- -D warnings`、`pnpm lint` 和
  `pnpm test` 全部通过。不用手动格式化：机器人会格式化每个 PR 并把结果提交回去（本地可运行
  `pnpm format`，效果相同）。提交信息遵循
  [Conventional Commits](https://www.conventionalcommits.org/)。
- **安全问题**请按 [SECURITY.md](./SECURITY.md) 的流程反馈，不要提交公开 Issue。
- **无障碍问题** —— 已知限制和反馈方式见 [ACCESSIBILITY.md](./ACCESSIBILITY.md)（英文）。

### 开发

Easy Complete 由三个协作进程组成：桌面应用（`easy-complete`，承载补全浮层和设置界面）、读取
shell 编辑缓冲区的伪终端（`ecterm`），以及 `ec` CLI，三者通过 Unix 套接字以 Protobuf 通信。
[工作原理](./docs/how-it-works.md)（英文）跟随一次按键走完整条链路。

[AGENTS.md](./AGENTS.md) 是完整的架构与贡献指南：工具链、crate 索引、IPC、构建与测试命令、
内置 spec 和发布流程都在其中。

从源码构建并安装：

```bash
git clone https://github.com/chen86860/easy-complete.git
cd easy-complete
./scripts/install.sh    # 构建、安装到 /Applications，并配置 shell 集成
exec $SHELL
pnpm dev:autocomplete   # 可选：监听补全 UI（端口 3124）
```

## 📜 许可证

采用 MIT 许可证。Easy Complete 基于上游 Amazon Q Developer CLI，并在
[LICENSE](./LICENSE) 中保留其原始版权声明。
第三方版权与许可证条款集中收录于
[THIRD_PARTY_NOTICES.txt](./THIRD_PARTY_NOTICES.txt)。

许可证只覆盖代码，不包括 Easy Complete 的名称、Logo 和图标。发布 fork 时须更换名称和图标，详见
[TRADEMARKS.zh-CN.md](./TRADEMARKS.zh-CN.md)。

## 🙏 致谢

补全规则最初来自 [withfig/autocomplete](https://github.com/withfig/autocomplete)，spec 依赖库和
构建工具来自 [withfig/autocomplete-tools](https://github.com/withfig/autocomplete-tools)，两者均由
Fig 及其贡献者以 MIT 许可证发布。感谢所有编写和维护它们的人。
