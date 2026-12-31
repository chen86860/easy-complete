# Changelog

[English](./CHANGELOG.md) · **简体中文**

## Unreleased

- 新增：`tui`（Vercel Labs 的终端应用开发工具）的补全（#397，感谢 @TensorFace）
- 修复：GitHub CLI 2.107 补全支持 PR 审核附件和仓库哈希算法选项
- 变更：设置窗口更贴近 macOS「系统设置」：开关和按钮更小，间距和颜色随之调整，窗口未激活时标题和侧边栏会变淡
- 变更：设置「补全」新增「命令来源」分组，放「从帮助信息学习命令」和它的缓存
- 变更：「仅补全已安装的命令」不再显示在设置里，默认保持开启。如果已安装的命令没有补全，可运行 `ec settings autocomplete.onlyInstalledCommands false` 关闭
- 修复：按 Tab 走到最后一个候选后会回到第一个；途中遇到 `--help` 这类选项不再直接插入，候选名大小写不同或属于模糊匹配时也不再改动你已输入的内容
- 修复：开启「按 Tab 才显示」后，只有一个候选时按 Tab 会直接补全，不再只是弹出列表

## v2.12.0 - 2026-12-14

- 新增：`biome`、`opencode`、`orb` / `orbctl`、`jj`（Jujutsu）、`lazygit` 和 `duckdb` 的内置补全
- 变更：刷新 `zoxide`（0.11）、`mise`（2026.12）和 `atuin`（18.26）补全，同步新增的子命令与选项（如 `zoxide edit`、`zoxide import`、`mise skills add`、`mise bootstrap pull`、`atuin hub`）
- 新增：支持从用户受信任目录 `~/Library/Application Support/easy-complete/specs/` 加载个人自定义补全脚本（无需开启开发者模式，可覆盖内置补全；不再读取旧的 `~/.fig/autocomplete/build/`）
- 新增：「从帮助信息学习命令」支持透传 `mise`、`volta`、`asdf` 及简单 `exec` 包装脚本 shim，增强 `[a|b|c]` 与 `(one of: ...)` 等选项枚举值解析，并在设置「补全」中新增“清除缓存”按钮
- 变更：未在当前 Shell 环境中安装的命令不再加载内置补全；Shell 内建命令、函数、别名和远程会话不受影响，可在设置「补全」中关闭「仅补全已安装的命令」（#365）

## v2.11.0 - 2026-12-07

- 变更：安装包更小，设置输入法不再调用 Python
- 修复：同一台 Mac 上的其他用户无法再连接 Easy Complete；项目里 `.fig/autocomplete/build/` 下的补全脚本只在开发者模式下加载，在下载来的仓库里打开终端不会运行它们
- 修复：数字键选词恢复正常，大小写完全匹配的结果重新排在前面，脚本补全插入的文本会转义特殊字符
- 修复：在设置里保存列表项（如禁用命令列表）不再误报“保存失败”，切换 Dashboard 语言时不再闪现权限页
- 修复：在 `ecterm` 里删除中文或 Emoji 时退格不再多删；设置窗口关闭时，`ec://dashboard/...` 链接也能打开它
- 修复：`ecterm`（粘贴非法 UTF-8、大量连续输出）、输入法辅助进程，以及 `FOO= cmd` 这类命令的补全中的崩溃和卡死
- 修复：`scripts/uninstall.sh` 不再关掉它所在的终端，并保留软链接形式的 shell 配置文件

## v2.10.0 - 2026-11-30

- 新增：没有内置补全的命令，会从它自己的 `--help` 读取子命令和选项，每个安装版本只读一次。只运行编译好的程序和 Python、Node、Ruby 脚本，不会运行 macOS 系统工具。可在设置「补全」中关闭「从帮助信息学习命令」（#280）
- 新增：macOS 首选语言为简体中文时，更新窗口显示中文更新日志
- 新增：`ghostty`、`ffprobe`、`diskutil`、`hdiutil`、`git lfs` 和 `sv`（Svelte CLI）的补全。主题、字体、编解码器、磁盘和已挂载的镜像直接取自你的 Mac，抹掉或覆盖磁盘的命令会标为危险操作（#337–#342，感谢 @kitschpatrol）
- 变更：`atuin` 补全更新到 atuin 18.25，新增 `threads`、`mcp`、`config`、`daemon`、`scripts`、`doctor` 等原 spec 之后加入的命令，移除 `server` 和 `uuid`
- 变更：`gh`、`mise`、`uv` 补全跟上 gh 2.105、mise 2026.11 和 uv 0.13，补上 spec 缺少的命令和选项，例如 `gh release create`、`gh discussion`、`mise dotfiles`、`mise bootstrap`、`uv auth` 和 `uv format`

## v2.9.0 - 2026-11-23

- 新增：支持 Orca 和 Antigravity IDE（#268，感谢 @MichaelChene）
- 变更：`ec uninstall` 会移除 Easy Complete 安装的全部内容，包括应用本身；Homebrew 安装会通过 `brew uninstall --zap` 移除（#283、#287、#290）
- 变更：`ec --help` 会列出 `ec uninstall` 和 `ec debug`（#283）
- 变更：辅助功能授权引导补充了用列表的 + 按钮添加的方式，适用于拖拽不生效的情况（#302）
- 修复：补全的名字含有 `;`、反引号，或文件名含有 `$` 时会加上引号，按回车不会把其中一部分当作命令执行（#305）
- 修复：已安装的命令比所有分版本补全都旧时，改用最旧的那份而不是最新的，例如 pnpm 9 会得到 pnpm 10 的补全（#272，感谢 @joshuaallgaier2-cmd）
- 文档：新增 [docs/how-it-works.md](./docs/how-it-works.md)，说明 Easy Complete 如何读取输入内容、定位补全浮层并插入补全
- 文档：新增 [ACCESSIBILITY.md](./ACCESSIBILITY.md)（#297）和 CONTRIBUTING 的中文版 CONTRIBUTING.zh-CN.md（#266）

## v2.8.0 - 2026-11-16

- 新增：`magick`（ImageMagick 7）、`llm`、`exiftool`、`osxphotos` 和 `gittower` 的补全。颜色空间、模型、标签名这类选项值，直接取自你本机安装的工具（#238–#242，感谢 @kitschpatrol）
- 新增：每个 DMG 都附带构建来源证明。运行 `gh attestation verify Easy-Complete-arm64.dmg --repo chen86860/easy-complete` 可以确认它出自本仓库的发布流程
- 变更：最低系统要求改为 macOS 13 Ventura。不再支持 macOS 12，仍在使用的 Mac 会停留在 2.7.0
- 变更：`pnpm` 的补全会匹配你安装的版本：pnpm 10、11、12 各有对应的命令和选项（#237，感谢 @kitschpatrol）
- 修复：设置「外观」中选中的主题，边框改为跟随系统强调色，不再固定为蓝色
- 修复：`autocomplete.scriptTimeout` 设为 0 或负数时，依赖脚本的补全不再消失
- 文档：CONTRIBUTING.md 逐步说明如何为某个命令新增或修正补全

## v2.7.0

- 新增：如果本机装了需要输入法的终端（Ghostty、Kitty、WezTerm、Zed 等），首次设置会要求安装输入法，并列出检测到的终端。可以跳过，跳过后不再询问
- 新增：设置页的「共享匿名使用数据」旁增加隐私政策链接
- 变更：更新提示一律在安装前询问，去掉了「自动下载并安装更新」选项。菜单栏应用很少退出，退出时静默安装会让人长期停在旧版本
- 变更：历史建议改为直接读取 Shell 的历史文件，不再启动会执行整份 Shell 配置的登录 Shell
- 变更：新开终端更快：每个 Shell 配置文件只调用一次 `ec`，原来是两次
- 变更：新装机在完成首次设置之前不发送任何使用数据；关闭使用数据后，会删除本地为此保存的全部内容
- 变更：设置中的主题预览直接使用补全弹窗的主题文件，和终端里看到的一致
- 变更：首次设置和设置窗口更贴近 macOS 习惯：文案更短、一屏只有一个主按钮、每个控件都能被 VoiceOver 读出、主题可用方向键切换，按 Esc 不再关闭窗口
- 修复：全屏的终端（如 iTerm2、IntelliJ）上也能显示补全，并显示在正在输入的那块屏幕上（#221，感谢 @EmreErinc）
- 修复：刚启动的应用（如 JetBrains IDE）现在会被正确跟踪，不再被忽略
- 修复：点击补全项不再抢走终端的焦点
- 修复：fish 的历史建议不再丢掉最近用过的命令
- 修复：更新内置的 SQLite，修复 CVE-2026-119375
- 文档：Homebrew 安装命令去掉 `--cask`：`brew install chen86860/tap/easy-complete`
- 文档：新增 Easy Complete 名称和图标的品牌使用政策

## v2.6.0

- 新增：可以在设置窗口中为指定命令关闭补全
- 新增：已是最新版本时，更新提示框会附上版本历史链接
- 变更：Easy Complete 不再记录你执行的命令。历史建议改为读取 Shell 自己的历史，因此会遵循 Shell 的规则，例如以空格开头的命令不进历史。应用启动时会删除旧版本保存在 `data.sqlite3` 和明文 `history` 文件中的历史
- 变更：输入法只记录错误，不再记录你在哪些应用中输入；升级时会删除旧日志
- 变更：补全浮层不再从网络加载图片。spec 图标改为随应用打包，不再从 GitHub 和各工具官网加载；源地址已失效的图标显示为通用图标
- 变更：`ec issue` 不再附带 `PATH` 和当前目录，改为附带正在运行的 App 版本、所用终端及其版本（`TERM_PROGRAM`），以及 `ec doctor` 各项检查是否通过
- 变更：`ec uninstall` 和 `scripts/uninstall.sh` 会一并删除日志
- 变更：匿名使用统计新增系统语言，并在每次安装后各记录一次首次使用的节点（首次连接终端、首次显示和采纳建议、各个设置步骤）。`ec telemetry disable` 仍可全部关闭
- 变更：设置窗口重新整理为「通用」「补全」「外观」「关于」四页，改用系统设置的样式和原生开关、弹出按钮，每项设置都附有说明
- 变更：更新 `npx`、`pnpx`、`bunx` 后推荐的包：移除 Fig 已停服的工具和已废弃的包，新增 `@tanstack/cli`、`create-vite`、`create-expo-app`、`shadcn`、`vitest`、`wrangler` 等常用工具
- 修复：bash 的历史现在会出现在历史建议中
- 修复：在应用外修改的设置（如 `ec telemetry disable`、`ec settings app.disableAutoupdates true`）无需重启即可对运行中的应用生效
- 修复：设置窗口跟随系统强调色，切换浅色或深色模式后也会继续跟随系统
- 修复：切换「登录时启动」时，开关不再弹回
- 文档：隐私页面和 README 列出了应用可能发起的全部联网请求、留在本机的数据，以及各自的关闭方式

## v2.5.0

- 新功能：授予辅助功能权限改为拖拽完成。点击「授予辅助功能权限」后，把小面板里的 Easy Complete 拖进系统设置的列表即可
- 新功能：支持 Herdr 终端（#205）
- 修复：输入法改为可选。Terminal.app 和 iTerm2 本来就不需要它；拒绝安装后不会再挡住设置窗口，升级后也不会再次询问（#206）
- 变更：启动时不再弹出 macOS「想要控制这台 Mac」的对话框。辅助功能失效时（例如重新安装后），会打开设置窗口引导修复
- 变更：安装输入法时 macOS 的确认框会显示 Easy Complete，设置页也说明了它只读取光标位置，不会读取你输入的内容
- 变更：Rex 能正确显示 Claude Code、Codex 等 Agent 的图标

## v2.4.1

- 修复：主进程内存不再持续增长。此前每次读取辅助功能属性都会泄漏一个 `AXUIElement`，运行 3 小时后累积 430 万个（约 350 MB），现在稳定在 50 MB 左右（#203）
- 性能：历史建议关闭时，启动不再解析并常驻 Shell 历史，补全弹窗内存减半（148 MB → 74 MB）。`ssh`、`scp` 等 spec 的参数历史在首次用到时再加载（#203）
- 变更：历史模式（`beta.history.mode`）默认改为关闭，需要在弹窗中显示历史命令时，可在「行为 → 历史记录」中开启
- 变更：移除 Ctrl+R 切换历史模式及「使用上方向键浏览历史」设置（`autocomplete.navigateToHistory`），Ctrl+R 交还给 Shell 自带的反向搜索

## v2.4.0

- 新功能：支持 Kiro 终端（`dev.kiro.desktop`）。和其他基于 VS Code 的编辑器一样，补全弹窗会跟随其内置终端的光标（#201）
- 新功能：在「设置 → 关于 → 更新」中新增「接收 Beta 版更新」开关（`app.betaUpdates`，默认关闭）。开启后会检查独立的 beta 更新源并安装预览版本，正式版也会照常从这里推送
- 修复：在以 `#` 开头的行上按 Enter，不再被改写成 Amazon Q 遗留的、会报错的 `ec translate '…'` 命令。`ai.terminal-hash-sub` 设置已移除，`#` 开头的行原样交给 Shell
- 修复：设置页显示的默认值与应用实际使用的一致（「插入尾随空格」开启、字号 12.8、最大宽度 320），设置页和补全弹窗从同一份默认值表读取
- 修复：macOS 27 上点击菜单栏图标不再无响应（`tray-icon` 0.26.1、`muda` 0.21.2、`tao` 0.37.1），图标保持 18 pt 大小
- 修复：Nushell 提示色中含有未闭合的 `/*` 注释时，`ecterm` 不再崩溃
- 修复：Otty 带判断的 Shell 集成代码块位于 `~/.zshrc` 或 `~/.bashrc` 中我们的代码块之后时，`ec doctor` 和设置页不再误报需要设置
- 修复：更新存在安全公告的依赖，包括 `rustls`、`time`、`h2`、`crossbeam-epoch`、`event-listener`、`quinn-proto`、`zod` 和官网的 `dompurify`
- chore: `wry` 从 0.49.0 升级到 0.57.0，修复了关闭 webview 与响应其自定义协议请求之间的竞争（#199 崩溃所在的区域），以及异步自定义协议请求得不到响应的问题
- chore: 移除已不起作用的 Amazon Q 遗留代码（inline shell completion 脚本、`FigAutosuggestionColor` 提示符上报、`ec _ callback`、SSH 远程安装提示），以及经由 `shell-color` 引入的 Nushell 依赖（56 个包）
- ci：发布 tag 会先运行完整 CI 再构建；Rust 和 npm 的 lockfile 在每次变更时及每周进行安全公告审计

## v2.3.9

- 修复：Easy Complete 仍在运行时，执行 `ec doctor`、`ec launch` 等会启动 App 的命令不再删除 `desktop.sock`。此前如果检测漏掉了正在运行的 App（例如在 AI 代理的命令执行环境等屏蔽了 LaunchServices 的沙箱中），socket 会被删掉，所有终端的补全都会失效，直到执行 `ec restart`。现在只有在没有进程监听时才会删除该 socket（#199）
- 修复：WebView 被释放时，若其 `ecresource://` 或 `spec://` 请求的响应尚未返回，App 会崩溃（`tokio-rt-worker` 线程上的 `EXC_BAD_ACCESS`）。`wry` 从 0.48.1 升级到 0.49.0，在响应送达前保持 WebView 存活（#199）
- chore: Rust 工具链从 1.87.0 升级到 1.97.0，并修复新增的 clippy lint（主要是把嵌套 `if` 合并为 let-chains）。1.98 及以上暂不可用：`apple-bundle` 0.1.4 在这些版本上无法编译
- chore: Node 从 22 升级到 24 LTS（`engines.node` 改为 `>=24 <25`），mise 中的 Python 从 3.11 升级到 3.13
- chore: `rustls-webpki` 从 0.103.15 升级到 0.103.16，`webpki-roots` 从 1.0.3 升级到 1.0.10

## v2.3.8

- 修复：`ecterm` 在尺寸为 0 的终端中启动时（例如 Zellij 恢复会话后重新运行的窗格）不再因 `index out of bounds` 崩溃。终端尺寸现在至少按 1 行 × 2 列处理（#191）

## v2.3.7

- 变更：herdr 窗格中的 Shell 不再启动 `ecterm`，恢复为 v2.3.5 的行为
- 修复：升级存在安全公告的依赖：`vitest` 4.1.11、`rand` 0.8.6 / 0.9.3 / 0.10.3，以及官网的 `js-yaml` 4.3.2 和 `sharp` 0.35.4（随 wrangler 4.136 升级）
- 维护：移除未使用的内部 crate（`fig_test_utils`、`figterm2`、`fig_desktop` 模糊测试目标）和未被引用的图标资源

## v2.3.6

- 修复：herdr 窗格中的 Shell 现在会启动 `ecterm`，补全下拉菜单可以正常出现。herdr 服务进程会继承启动它的 ecterm 会话中的 `Q_TERM`，所有窗格也随之继承，因而被误判为已处于 ecterm 中而跳过。现在 herdr 与 tmux、Zellij 一样按多路复用器处理。更新后需执行 `herdr server stop` 重启服务，新窗格才会生效

## v2.3.5

- 变更：没有可插入的公共前缀时，Tab 现在下移一个建议项，而不是只让窗口抖动一下、什么都不做。有公共前缀时行为不变，因此只有原先无效的那次按键会有变化——配合 Shift+Tab，Tab 键现在可以在列表中上下移动（#188）
- 新增：设置面板「行为 → 键盘与插入」中新增「Tab 键行为」，可在补全公共前缀、下移一项、插入选中项以及两者的组合之间选择。此前键位设置在设置面板中没有入口，只能通过 `ec settings autocomplete.keybindings.tab` 修改；新值在之后打开的终端中生效

## v2.3.4

- 修复：仅在 stdin 和 stdout 均为交互式终端时启动 `ecterm`，避免桌面版 Homebrew 安装及其他重定向 Shell 会话出现 `stdin and stdout must both be tty handles` 错误
- 调整：安装、Shell 配置、登录项同步和卸载流程不再迁移、删除或改写 Amazon Q 与 Fig 文件；Easy Complete 现在只管理自身创建的文件和注册项
- 维护：移除未使用的旧集成检查、迁移辅助函数、常量和未启用的 `figterm` 模块

## v2.3.3

- 新增：内置直接由 `ec` CLI 生成的补全规则，使 Easy Complete 自身的命令和选项始终与发布的二进制保持一致
- 变更：移除上游遗留的 `ec-chat`、SSH 集成、内联 Shell 补全命令、多路复用器，以及不再使用的 Amazon Q 登录、CodeWhisperer、用户资料和遥测功能
- 变更：应用更新统一由 Sparkle 处理，保留后台检查、自动下载、「检查更新」弹窗和 `ec update`，并移除旧的 Amazon 托管更新器
- 维护：移除孤儿内部命令、无引用设置、废弃协议消息和不再支持的安装器代码

## v2.3.2

- 修复：保持菜单栏图标原有形状，生成 Retina 分辨率资源并消除边缘锯齿（#187）
- 修复：为应用图标添加透明留白，使其在 Dock 和 Finder 中与相邻图标的大小一致（#186）

## v2.3.1

- 修复：程序已在运行时再次打开 Easy Complete，现在会重新弹出设置窗口——macOS 的 LaunchServices 只会唤醒已有进程而不会启动第二个，因此「已在运行」的处理分支根本不会执行，而应用自己的 reopen 处理函数因为 tao 的 app delegate 已实现同名方法而从未生效。隐藏菜单栏图标后，这是回到设置面板的唯一入口

## v2.3.0

- 新增：设置面板「行为」中新增「显示菜单栏图标」开关，无需借助第三方菜单栏管理工具即可隐藏菜单栏图标——底层的 `app.hideMenubarIcon` 设置本就会实时生效，只是设置界面里一直缺少入口
- 变更：内置补全规则升级至 `@chen86860/autocomplete-specs` 3.1.0，新增 19 个规则（`glab`、`grok`、`herdr`、`hf`、`llama-cli`、`llama-server`、`markitdown`、`mise`、`mkcert`、`ninja`、`protoc`、`swiftlint`、`tesseract`、`whisper-cli`、`xcbeautify`、`xz`、`yq`、`yt-dlp`、`zstd`），并更新 `claude`、`codex`、`copilot` 规则

## v2.2.2

- 修复：Shell 历史建议改为按最近使用倒序排列——历史记录本身是从旧到新读取的，去重时又保留了最早出现的那条，因此输入 `git` 时排在最前面的是很久以前用过的命令，而不是一分钟前刚执行的 `git status`。历史参数值的顺序同样调整

## v2.2.1

- 修复：忽略输入法客户端在窗口已失效后上报的空光标矩形——全零矩形会被解析到屏幕原点，把补全浮层钉在主显示器角落，多显示器环境下就表现为浮层跑到了终端所在屏幕之外的另一块屏上
- 修复：在 VS Code、Cursor、Windsurf 等 Electron 终端中，窗口内焦点转移时隐藏补全浮层——点击编辑器、侧边栏、其他终端面板或关闭终端标签页既不改变焦点窗口也不切换应用，此前浮层会一直停留在屏幕上直到其他事件将其隐藏
- 修复：焦点移动时清除缓存的终端光标元素，浮层不会再锚定在用户刚离开的那个面板上
- 修复：辅助功能权限改为每次启动都检查，而非每个版本只检查一次——覆盖安装同一版本会使授权失效，但系统设置里的勾选仍然保留，此前应用会毫无提示地失效
- 新增：辅助功能权限缺失时在菜单栏显示警告与修复入口（静默启动时这是唯一能触达用户的界面），并在授权变更后立即刷新

## v2.2.0

- 修复：请求尺寸未变化时不再重设补全窗口大小，隐藏时也不再把窗口缩到 1x1——这两种操作都会让 WKWebView 重建底层图形表面，导致内存随每次按键和每次显示/隐藏持续增长
- 修复：补全 WebView 存活过久或累计过多次尺寸变化后，会在隐藏时重建一次以释放 WebKit 保留的图形表面，并移除它所取代的固定 24 小时页面刷新
- 变更：项目改为仅采用 MIT 许可证，应用包内随附 `LICENSE`、`NOTICE` 和自动生成的 `THIRD_PARTY_NOTICES.txt`，并在发布构建中校验这些文件
- 新增：设置面板「关于」中新增「开源许可证」入口，可直接打开应用内附带的许可证文件
- 变更：恢复 AppKit 原生的红绿灯按钮位置，并围绕它重新对齐设置面板侧边栏，导航行更紧凑、分组标题更贴近 macOS 风格
- 构建：升级 React 至 19、zustand 至 5、ESLint 至 10、Protobuf 工具链至 Buf 2.13 / Prost 0.14，以及其余 Rust 与 TypeScript 依赖
- 文档：新增文档中心，补充 Ghostty、Otty、kitty、WezTerm、Alacritty、Zed、iTerm2 的终端配置指南，并提供官网主要页面的简体中文版本
- 变更：隐私政策迁移至 `/privacy-policy`（旧地址会自动跳转），为每个页面设置独立的 sitemap `lastmod`，并为已翻译页面声明 hreflang

## v2.1.1

- 修复：历史记录模式保持默认值时，补全列表重新显示 Shell 历史——此前设置面板显示为「与补全建议一起显示」，但该设置从未真正写入，而代码把未设置当作关闭处理
- 修复：`Process.run` 不再发送空的终端会话 ID，此前它以 `Some("")` 抵达宿主端导致 UUID 解析失败，使 zsh、bash、fish 三个历史来源在每次启动时都静默加载失败
- 修复：改为从编辑缓冲区上下文推断当前 Shell，不再依赖仅在命令执行前触发的 `processDidChange` 通知，因此会话中执行首条命令之前也能使用历史
- 修复：历史来源加载完成后主动重算建议，不再需要等到下次按键或修改设置才显示历史
- 修复：对应 Shell 的历史来源不可用时回退到本地历史数据库，与历史参数建议的既有行为保持一致
- 变更：历史建议图标由 emoji 改为圆角色块内的回转时钟，与列表中其他建议的图标风格统一
- 变更：「隐藏立即执行」改为正向的「显示立即执行」开关，打开时展开子选项而不是收起
- 变更：子设置项改用 macOS 系统设置的缩进内嵌分组样式，并移除只是复述标题的描述文字
- 变更：将设置界面配色抽象为语义化 CSS 变量，使浅色与深色模式保持同步

## v2.1.0

- 变更：桌面端未运行时完全停用 Shell 集成，让 VS Code Terminal Suggest、Otty 等终端保留各自的补全。该判断在 Shell 启动时做出，因此在应用启动前打开的终端本次会话不会被接管——启动 Easy Complete 后新开一个终端即可
- 修复：修正 Release 构建中 macOS 辅助功能事件的订阅方式，此前的未定义行为会让所有订阅都报告失败，导致浮层无法跟随焦点窗口
- 修复：某个辅助功能事件被拒绝时继续跟踪该窗口，而不是放弃整个应用的监听
- 修复：不再监听 Easy Complete 自身窗口，此前这会让浮层的显示被误判为切换应用并立即隐藏
- 修复：恢复首 token 命令补全，从登录 Shell 读取别名与完整 PATH，限时 1.5 秒并在失败时自动回退到非登录方式
- 修复：`Process.run` 的超时时间在转换为 protobuf `Duration` 时使用正确的毫秒到纳秒换算系数
- 修复：安装到 `/Applications` 时保留框架符号链接，使应用包通过 `codesign --verify --deep --strict` 校验，Sparkle 更新器保持有效
- 功能：新增 Otty 与 ChatGPT（Codex）终端支持，包括 Otty 的输入法光标跟踪与 Codex 的 xterm.js 光标定位
- 功能：兼容由 Otty 管理的 Shell rc 文件，当 Otty 占据文件末尾时不再将集成状态误报为损坏
- 功能：新增静默启动设置，应用在后台启动而不打开设置窗口
- 功能：将「立即执行」行改为父级开关，并提供尾随空格与危险命令两个子选项，同时新增首 token 补全开关
- 功能：补全浮层与设置窗口改为按需创建、空闲释放，`autocomplete.keepReady` 的修改无需重启即可生效
- 功能：设置界面支持简体中文与英文，并新增 Claude Light 补全主题
- 修复：阻止危险命令通过当前 token 的兜底路径进入「立即执行」行
- 变更：Release 构建关闭补全 WebView 的 DevTools，并停用 macOS AutoFill 辅助进程
- 构建：装配应用包时遵循 `CARGO_TARGET_DIR` 设置
- 修复：修补两个 lockfile 中已公开的 npm 安全告警，并将独立的 website 项目纳入 Dependabot 覆盖范围

## v2.0.50

- 修复：在清理 appcast 前先规范化 Sparkle 生成的含空格 delta 文件名，并在 delta 资产缺失或不匹配时让发布失败
- 变更：精简 `ec` 命令界面，移除废弃的 `setup` 与 `theme` 命令，隐藏内部命令，并在帮助信息中展示版本与项目地址
- 修复：`ec issue` 改用 GitHub 标准标题/正文链接，`ec update` 接入原生 Sparkle 更新器，Shell 集成安装改用受支持的 integrations 命令
- 构建：将已损坏的 pnpm 11.13.0 固定版本替换为 pnpm 11.14.0，恢复本地与发布构建

## v2.0.49

- 功能：新增官方 `chen86860/homebrew-tap` Cask，Easy Complete 现在可以通过一条 Homebrew 命令安装
- 文档：在中英文 README 与网站中将 Homebrew 设为推荐安装方式，同时保留已签名 DMG 作为手动安装选项

## v2.0.48

- 修复：Sparkle appcast 仅保留当前版本条目及其引用的 delta 文件，避免旧更新条目指向新版本未上传的资产
- 变更：设置窗口在生产构建中禁用浏览器右键菜单、检查元素和界面文字选择，同时保留可编辑控件的文字选择能力，并在本地调试构建中完整开放检查器

## v2.0.47

- 修复：回退到已验证稳定的 React 18、react-window 1 与 Zustand 4 补全运行时，解决 v2.0.46 升级后在终端输入时建议面板无法打开的问题
- 变更：保留兼容的 Vite 8、Vitest 4 及其他构建工具升级，同时将补全列表、尺寸监听和状态更新恢复为稳定实现
- 修复：纠正本地安装脚本的仓库根目录与构建脚本路径，确保从仓库根目录正确装配并安装应用
- 功能：新增安装、故障排查、Ghostty 与 Fig 替代方案网站指南，并补充各路由的 SEO 元数据
- 测试：通过生产构建、lint、177 项测试及已安装应用的终端冒烟验证确认回退有效

## v2.0.46

- 变更：将前端运行时与构建工具升级到 React 19、Vite 8、Vitest 4、TypeScript 6、Zustand 5、Zod 4 和 react-window 2；Tailwind 保持在兼容 Safari 15 的最新 v3 版本
- 变更：使用浏览器原生 ResizeObserver 替代仅支持 React 18 的封装，迁移列表虚拟化与 Zustand 5 的严格状态更新，并按 React 19 行为调整设置输入框和 Hooks
- 维护：刷新兼容的 lint、格式化、codegen 与工作区依赖，移除废弃类型和未使用的 lint 插件，迁移 Vitest workspace 配置，并锁定已修复的传递依赖以保持安全审计无漏洞
- 测试：在 Node 22.23.1 下重复执行全量构建、覆盖率测试和随机顺序测试，共 177 项测试通过

## v2.0.45

- fix: 文件与目录建议图标改用真实图片元素渲染；本地图标加载失败时自动回退到内置图标
- change: WebView 编译目标升级至 Safari 15，移除旧浏览器兼容与 polyfill 依赖，并将本地和 CI 工具链统一为 Node 22.23.1 与 pnpm 11.13.0
- change: macOS 发布链路端到端收敛为纯 ARM64；删除废弃的 universal/Linux/Windows Makefile 与 Linux 打包资源，签名前裁掉 Sparkle 的 Intel slices，并在应用和 DMG 装配阶段拒绝非 ARM 二进制
- chore: 删除废弃或未使用的前端类型与依赖、精简 lockfile、降低 API 请求 codegen 噪音，并修正 README 中的 CLI crate 与二进制名称

## v2.0.44

- feat: 移除无条件安装的 macOS LaunchAgent，改为由用户控制的登录启动集成；macOS 13+ 使用 `SMAppService.mainAppService`，macOS 12 回退到不启用 `KeepAlive` 的 LaunchAgent
- fix: 登录启动设置现在与系统真实注册状态同步；升级时迁移并清理两种历史 LaunchAgent，登录启动保持静默，卸载时完整注销所有启动项
- change: 在 Rust 构建参数和应用包元数据中明确将 macOS 12 设为最低支持版本
- chore: 将 nightly 专属 rustfmt 配置迁移到仓库固定的 stable 工具链，同步更新 CI、安装环境和文档，并对 Rust workspace 完成一次机械格式化

## v2.0.43

- fix: autocomplete 窗口处于 disabled 状态时仍允许向 webview 发送 emit 事件，使 Dashboard 聚焦期间修改的补全主题等设置可以立即生效，不再需要重启才能刷新
- fix: 切换主题时保持 Dashboard 使用 macOS 原生主色调；主题设置现在只影响命令补全下拉框
- chore: 删除本 fork 未接入 CI 或 workspace 的上游 `figterm` / `fig-api` 测试脚手架、独立 Shell 启动性能分析脚本，以及过时的模型 ZIP Git LFS 规则

## v2.0.42

- feat: 设置面板从五个分区精简为三个（Appearance / Behavior / About）—— History 设置合并为 Behavior 内的卡片，Advanced 分区移除
- feat: 从设置界面移除低频且危险的选项（自动执行危险命令 / git 别名、接受建议后立即执行、脚本超时等冷门开关）；这些设置仍可通过 `ec settings` 命令修改
- feat: 重构 About 页 —— 反馈问题入口移入 Troubleshooting 卡片、与 `ec doctor` 诊断相邻，GitHub / Release Notes 移至版权声明上方的页脚区，版本徽章点击即可复制版本信息，并全面精简了描述文案
- feat: 设置窗口启用 macOS 原生毛玻璃效果，并随窗口焦点状态联动样式
- change: 默认主题改为 `github-dark`，开机自启默认关闭

## v2.0.41

- feat: 扩充匿名统计事件 —— 新增 `daily_heartbeat`（活跃设备统计，24 小时最多一次）、`integration_installed`（带 `integration` 属性）、`app_uninstalled`（由 `uninstall.sh` 上报），`app_opened` 增加 `is_startup` 属性以区分开机自启与手动打开
- feat: 高频补全事件（`autocomplete_shown` / `autocomplete_accepted`）改为本地 SQLite 聚合计数，随每日心跳以 `count_*` 属性批量上报 —— 每天一个请求，而不是每次按键一个
- feat: 统计事件新增 `shell`（登录 Shell）与 `terminal`（终端模拟器 best-effort 检测）公共属性
- fix: 发送失败的统计事件会持久化到离线队列（`telemetry_queue.jsonl`，上限 200 条，保留原始时间戳），在下次启动或下次发送成功时补发，不再静默丢失
- fix: 统计上报的 HTTP 客户端现在携带 `easy-complete/<version>` User-Agent —— 无 UA 的请求会被分析代理前面的 Cloudflare Bot 防护直接拦截
- fix: 注册之前未挂载的 `ec telemetry` 子命令（`enable` / `disable` / `status`，及供安装/卸载脚本使用的隐藏 `track`）；CLI 来源的事件在进程退出前会等待发送完成
- fix: 设置页「反馈问题」链接改为指向仓库 issues 列表，不再跳转模板选择页

## v2.0.40

- fix: 更新 bundled completion specs 至 `@chen86860/autocomplete-specs@3.0.7`，修复 `pnpm` spec 运行时 import 崩溃导致 `pnpm` 无法打开补全面板的问题
- test: upstream specs 包现在会在编译后 smoke import 生成的 spec 文件，避免顶层运行时错误进入下游发布

## v2.0.39

- feat: 更新 bundled completion specs 至 `@chen86860/autocomplete-specs@3.0.6`，刷新 `bun`、`npm`、`pnpm`、`rush`、`yarn` 等标准库 specs，并保留现有 `aws` / `az` 排除策略
- chore: 将 `@chen86860/autocomplete-specs` 作为 root npm devDependency 管理，由 `package.json` 与 `pnpm-lock.yaml` 固定版本；`sync-bundled-specs.mjs` 默认从 `node_modules` 读取已安装包，不再直接从 npm registry 下载 tarball

## v2.0.38

- perf: bundled completion specs 在原有排除 `aws` 的基础上新增排除 `az`（Azure CLI）命名空间，`bundle/specs` 体积从 ~40MB 降至 ~31MB（绝大多数用户不会用到这两个云厂商 CLI）
- docs: changelog 拆分为英文版 `CHANGELOG.md` 和中文版 `CHANGELOG.zh-CN.md`，与仓库现有的 `README.md` / `README.zh-CN.md` 命名习惯保持一致；`scripts/bump-version.sh` 与 `CLAUDE.md` 现在会提示每次发版需同时更新两个文件

## v2.0.37

- feat: 更新 bundled completion specs 至 `@chen86860/autocomplete-specs@3.0.5`，新增 `bash`、`corepack`、`pbcopy`、`sha256sum`、`sleep`、`xattr` 等内置 specs，并刷新 `brew`、`bun`、`copilot`、`gh` 等标准库 specs

## v2.0.36

- feat: 更新 bundled completion specs 至 `@chen86860/autocomplete-specs@3.0.4`，刷新 `claude`、`dynamic`、`gemini`、`pnpm` specs

## v2.0.35

- perf: 新增 `dist` 发布构建 profile（thin LTO + `codegen-units=1` + `strip` + `panic=abort`），分发二进制体积大幅下降（如 `ec` 18.9MB → 8.6MB），且不影响本地 `cargo run --release` 迭代速度
- perf: 移除 autocomplete overlay 主 bundle 中的死代码/仅调试用 polyfill（`@juggle/resize-observer`、`util`、`deep-object-diff` 改为按需动态加载或内联实现），主 chunk 从 632KB 降至 545KB
- ci: 新增 `dist` profile 冒烟构建，提前暴露发布构建专属问题（`panic=abort`/LTO/strip）

## v2.0.34

- feat: bundled completion specs 改为从 npm 包 `@chen86860/autocomplete-specs` 同步，替代旧的 GitHub release zip 更新方式
- feat: 更新 bundled completion specs 至 `@chen86860/autocomplete-specs@3.0.3`，并继续从实际文件树生成 `index.json` 以保留 `dynamic` 等 diff-versioned specs

## v2.0.33

- feat: 更新 bundled completion specs 至 `chen86860/autocomplete-specs` 的 `spec-build-number-0.4.0` release，刷新 `claude`、`codex`、`gemini`、`dynamic` 等标准库 specs

## v2.0.32

- feat: 更新 bundled completion specs 至 `chen86860/autocomplete-specs` 的 `spec-build-number-0.3.0` release，新增 `claude`、`codex`、`gemini`、`uvx` 等标准库 specs
- fix: 对命令面板不受内置资源支持的命名 Fig icon 增加 fallback，修复 `pnpm dev` 等 package.json scripts 建议显示空白文档图标的问题

## v2.0.31

- fix: 修复命令面板中 `fig://icon?...` 命名图标被错误改写为无效静态资源路径，导致部分命令前只保留空白占位、不显示图标的问题
- test: 为命令面板图标 URL 转换增加回归测试，确保命名 Fig icon 和外部 URL 不再被错误处理

## v2.0.30

- fix: release appcast 默认生成最多 8 个 delta，并拉取最近 8 个正式 release 作为 Sparkle archives 输入，覆盖更多旧版本到最新版的增量更新路径
- fix: 保持 appcast delta URL 与 GitHub release asset 文件名一致，避免 Sparkle 因 delta 404 回退到完整 DMG

## v2.0.29

- fix: dashboard 从菜单栏/二次启动打开时显式激活 macOS App，避免偶发触发“点击桌面/显示桌面”导致窗口被挤到角落

## v2.0.28

- feat: 将设置里的 Fuzzy Matching 设为默认开启，未写入用户配置时设置页和补全运行时都会默认启用模糊搜索
- chore: 新增共享默认设置入口，避免设置页显示状态和 autocomplete 实际行为不一致

## v2.0.27

- feat: 发布仓库清理与 CI 质量门禁正式版，包含重复 autocomplete package 移除、Easy Complete 品牌/发布元数据清理、PR CI gate 与 Rust/JS 测试修正
- fix: release workflow 对 `alpha` / `beta` / `rc` SemVer tag 使用更严格的 prerelease 判断，避免正式 Sparkle appcast 混入预发布版本

## v2.0.26

- feat: Sparkle 发布链路支持 delta update：release CI 会保留稳定 DMG 下载入口，同时生成版本化 Sparkle full-update DMG，拉取最近历史 release 作为 archives 输入，并上传 `appcast.xml` 与 `.delta` 更新包
- docs: 更新 Sparkle release 文档，补充 delta update 的 CI 行为、本地生成命令和需要上传的发布资产

## v2.0.25

- feat: 更新 bundled completion specs 至 `chen86860/autocomplete-specs` 的 `spec-build-number-0.2.0` release，并重新生成随包内置的 `bundle/specs`

## v2.0.24

- feat: 自动更新路径补充 `info!` 级日志(arming 计划检查、Sparkle framework 加载、updater 就绪并关闭自动下载、手动/后台检查触发、计划更新弹窗前激活 app)——此前全程仅 `debug!` 且 `fig_log` 默认 ERROR 级,排查时日志空白;现可在 `Q_LOG_LEVEL=info` 下观察完整自动更新时间线
- fix: 托盘"更新不可用"提示由误导性的 _"Sparkle.framework is not bundled in this build"_ 改为准确描述(更新器无法启动:framework 缺失或初始化失败,详见日志)

## v2.0.23

- fix: 自动更新仍"用不了"的真正根因——后台检查到新版本时 Sparkle 因 `automaticallyDownloadsUpdates`(`SUAutomaticallyUpdate` 默认值残留为 YES）走**静默下载安装**,而本应用 ad-hoc 签名且 `SUEnableInstallerLauncherService` 关闭、特权安装无法完成,导致既不弹窗也装不上(仅手动检查可弹窗);现在创建 updater 后显式 `setAutomaticallyDownloadsUpdates: NO`,强制后台检查改为弹窗提示,并在每次启动把脏默认值写回自愈
- fix: 新增 `ECSparkleUserDriverDelegate`(`SPUStandardUserDriverDelegate`),让 `LSUIElement` 菜单栏 agent 的计划检查弹窗立即出现在最前,而非被 Sparkle 的 gentle-reminder 推迟——`standardUserDriverShouldHandleShowingScheduledUpdate…` 返回 `YES`,并在 `willHandleShowingUpdate` 中 `activateIgnoringOtherApps:`

## v2.0.22

- feat: 补全 specs 改为从自维护的 fork [`chen86860/autocomplete-specs`](https://github.com/chen86860/autocomplete-specs) 的 Release 获取（其 CI 编译 `src/*.ts` 并发布 `specs.zip`），`sync-bundled-specs.mjs` 下载 zip 后自行按文件树推导 `index.json`；保留旧的逐文件 CDN 同步作为 fallback
- feat: spec 来源**锁定到固定 release tag**（`SPECS_TAG`，默认 `spec-build-number-0.1.0`）而非 `latest`，构建可复现、不会静默变更；可经 `BUNDLED_SPECS_TAG` / `BUNDLED_SPECS_RELEASE_ZIP` 覆盖
- docs: CLAUDE.md 更新 Bundled Specs，说明新来源与版本锁定机制

## v2.0.21

- perf: 精简打包的补全 specs——`sync-bundled-specs.mjs` 新增 `BUNDLED_SPECS_EXCLUDE`（默认排除 `aws`），同时过滤磁盘文件与 `index.json`，bundle 体积从 ~76 MB 降至 ~40 MB（AWS CLI specs ~36 MB / 419 条，绝大多数用户从不触发）
- feat: 打包的 `Info.plist` 增加 `LSApplicationCategoryType`（应用分类）与 `NSHumanReadableCopyright`（版权信息），版权年份自动生成、可经 `COPYRIGHT` 环境变量覆盖
- chore: 从源图 `icon.png` 重新生成 `icon.icns`、`AppIcon.iconset` 与各尺寸图标 PNG，三方保持一致
- chore: 移除未被任何构建脚本引用的 `bundle/dmg/VolumeIcon.icns`
- docs: CLAUDE.md 增加「Bundled Specs」小节，说明 specs 构建/排除机制及无网络回退的运行时行为

## v2.0.20

- fix: 修复自动更新「不自动检测」的问题——作为 `LSUIElement` 后台 agent 无法弹出 Sparkle 首次授权对话框，导致计划检查被静默禁用；现在创建 updater 后主动 `setAutomaticallyChecksForUpdates: YES`，并在打包的 `Info.plist` 中声明 `SUEnableAutomaticChecks` 与 `SUScheduledCheckInterval`（1 天）
- feat: 设置面板 About 页新增 Troubleshooting 卡片，指引用户在终端运行 `ec doctor` 进行诊断（命令可一键复制）

## v2.0.19

- feat: 新增 `fig_telemetry` crate，接入 PostHog 遥测（安装量、打开次数、版本分布），通过编译期环境变量 `POSTHOG_ENDPOINT` / `POSTHOG_API_KEY` 注入，未配置时静默禁用
- feat: 上报事件附带 `app_name`、`app_version`、`os_version`、匿名 `device_id`，支持多客户端区分
- feat: Onboarding 权限 gate 底部新增遥测告知区块与开关（默认开启）
- feat: 设置面板 About → Privacy card 提供遥测开关入口
- feat: GitHub Actions release workflow 支持通过 repository secrets 注入遥测配置
- fix: 修复自动检查更新失效问题——`SPUStandardUpdaterController` 改为通过 `exec_async` 在主线程创建，启动时的后台检查延迟 5 秒执行以确保 event loop 已就绪

## v2.0.18

- fix: dashboard 启动时权限检查期间显示 loading，避免权限页面一闪而过
- feat: 在权限 gate 中加入 Shell Integration 安装步骤，解决首次 DMG 安装后 .zshrc 无自动注入的问题；可访问性授权完成后方可操作
- fix: ec doctor 警告信息（bash/zsh dotfile check）现在显示检查项名称，与错误格式一致
- fix: ec doctor terminal 集成检查不再输出无意义的 `Q_TERM=` 空行，版本不匹配时改为显示具体版本号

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
