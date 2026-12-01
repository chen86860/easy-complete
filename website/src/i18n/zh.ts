import type {
  DocSection,
  Faq,
  Feature,
  Process,
  Reason,
  TerminalSupport,
} from "../data.ts";
import { GITHUB_URL, terminalSupport } from "../data.ts";
import type { DocsCopy, HomeCopy } from "./types.ts";

const glyphs = ["›_", "⌘", "◳", "⚡", "◆", "◐", "⊞", "$", "⇥"];

const featureDataZh: Array<Omit<Feature, "glyph">> = [
  {
    title: "行内补全",
    desc: "输入的同时给出 IDE 风格的建议——子命令、参数、选项和文件路径,按你真正想输入的内容排序",
  },
  {
    title: "数百种 CLI",
    desc: "开箱即用地支持 git、npm、docker、cargo、gh、kubectl 等大量常用工具的补全规格",
  },
  {
    title: "原生浮层",
    desc: "紧贴光标的轻量原生窗口,不是靠转义序列在提示符里硬画出来的",
  },
  {
    title: "原生且轻量",
    desc: "用 Rust 编写,在原生窗口中绘制,建议跟得上你的输入",
  },
  {
    title: "本地优先",
    desc: "无账号、无 AI 调用。spec 和图标随应用打包，建议在本机生成",
  },
  {
    title: "可换主题",
    desc: "与终端配色保持一致,内置 GitHub Dark 等多套主题",
  },
  {
    title: "到处都能用",
    desc: "多数终端开箱即用;Ghostty、Otty、Kitty、WezTerm、Zed 和 Alacritty 还能获得像素级光标跟踪",
  },
  {
    title: "IDE 内置终端",
    desc: "补全会跟着你进入 VS Code、Cursor、Kiro、Orca、Antigravity IDE、ChatGPT(Codex)以及 JetBrains 系 IDE 的终端",
  },
  {
    title: "一条命令完成安装",
    desc: "用 Homebrew 或 DMG 安装,首次启动时自动配置 Shell 集成,装好就能直接输入",
  },
];

const featuresZh: Feature[] = featureDataZh.map((d, i) => ({
  glyph: glyphs[i] ?? "›_",
  ...d,
}));

const reasonsZh: Reason[] = [
  {
    num: "01",
    title: "只做补全,别的都不做",
    desc: "没有聊天、没有 AI 助手、没有云端补全。一件事,做好",
  },
  {
    num: "02",
    title: "原生应用,不是插件",
    desc: "一个真正的 macOS 应用和真正的浮层窗口,而不是往提示符里塞一串转义字符",
  },
  {
    num: "03",
    title: "默认保护隐私",
    desc: "补全在本机生成。遥测只有匿名使用计数,一条命令即可关闭;所有联网请求都列在隐私页面",
  },
  {
    num: "04",
    title: "开源",
    desc: "MIT 协议。可以阅读源码、提交 issue,或从 GitHub 仓库自行构建",
  },
];

const faqsZh: Faq[] = [
  {
    question: "Easy Complete 是什么?",
    answer:
      "Easy Complete 是一款 macOS 终端自动补全应用,为命令行工具提供 IDE 风格的行内建议",
  },
  {
    question: "Easy Complete 在本地运行吗?",
    answer:
      "是的。建议在本机生成,无账号、无 AI 调用。少数 spec(如 npm、cargo)会在输入时联网查询包名;所有联网请求及关闭方式见隐私页面",
  },
  {
    question: "Easy Complete 会收集哪些数据?",
    answer:
      "只有匿名使用统计:应用启动、安装/更新事件,以及每日补全计数,关联到一个随机设备 ID。命令内容、补全文本和文件路径从不收集。随时用 `ec telemetry disable` 关闭——完整清单见隐私政策页面",
  },
  {
    question: "Easy Complete 支持哪些终端?",
    answer:
      "Easy Complete 支持 Ghostty、Otty、Kitty、WezTerm、Alacritty、Zed、Herdr、iTerm2、Apple Terminal、VS Code(含 Cursor、Windsurf 与 Trae)、Kiro、Orca、Antigravity IDE、ChatGPT(Codex)以及 JetBrains 系 IDE 终端。其中 Orca 与 Antigravity IDE 在 v2.9.0 加入",
  },
  {
    question: "如何安装 Easy Complete?",
    answer:
      "用 Easy Complete 的 Homebrew Cask 安装,或从 GitHub Releases 下载最新的 macOS DMG 并按安装指南操作",
  },
];

const processesZh: Process[] = [
  {
    bin: "easy-complete",
    crate: "fig_desktop",
    role: "原生应用宿主——承载补全浮层与设置面板(运行在 wry WebView 里的 React 应用)、系统托盘和窗口管理",
  },
  {
    bin: "ecterm",
    crate: "figterm",
    role: "位于 Shell 与终端模拟器之间的伪终端;拦截 Shell 编辑缓冲区来驱动补全",
  },
  {
    bin: "ec",
    crate: "ec_cli",
    role: "命令行入口——integrations、doctor、diagnostic、settings、uninstall 等子命令",
  },
];

const NOTE_ZH: Record<string, string> = {
  Ghostty: "安装时自动注册随附输入法；注册后用 ⌘Q 彻底退出并重开 Ghostty 生效",
  Otty: "输入法光标跟踪；与 Otty 写在 rc 文件末尾的集成块和平共存，建议先启动 Easy Complete 再打开 Otty",
  Kitty: "随附输入法跟踪。Kitty 所有窗口共享单个进程，重装输入法后需用 ⌘Q 完全退出再重启",
  WezTerm: "同时识别 wezterm 与 wezterm-gui；远程 SSH 多路复用域需在远端安装 Shell 集成",
  Alacritty: "随附输入法跟踪，支持在 tmux 窗格内工作；复用旧会话时新开一个 tmux 窗口即可加载",
  Zed: "仅作用于内置终端面板，与 Zed 自身的编辑器补全和代码预测互不干扰",
  Herdr: "herdr 智能体多路复用器的 GPUI 客户端，通过随附输入法跟踪光标",
  "JetBrains IDEs": "覆盖 JetBrains 全系 IDE 的内置终端",
  "ChatGPT (Codex)": "ChatGPT.app 里的 Codex 终端会话,通过 xterm.js 光标定位",
  Kiro: "基于 VS Code 的 IDE 的内置终端,通过 xterm.js 光标定位",
  Orca: "智能体开发环境里的终端面板,通过 xterm.js 光标定位",
  "Antigravity IDE": "基于 VS Code 的 IDE 的内置终端,通过 xterm.js 光标定位",
  "VS Code": "内置终端，含 Cursor、Windsurf 与 Trae；Easy Complete 未运行时自动退让，保留编辑器原生补全",
  iTerm2: "走 macOS 辅助功能路径，无需输入法；可与 iTerm2 Shell Integration 及 tmux -CC 模式共存",
  "Apple Terminal": "重载 Shell 后通过 macOS 辅助功能开箱即用",
};

const terminalSupportZh: TerminalSupport[] = terminalSupport.map((t) => ({
  ...t,
  note: NOTE_ZH[t.name] ?? t.note,
}));

const docSectionsZh: DocSection[] = [
  {
    id: "getting-started",
    title: "快速上手",
    summary: "从下载到第一次补全——装好应用,授予一项权限,重载 Shell",
    links: [
      {
        href: "/zh/install",
        label: "在 macOS 上安装",
        description:
          "Homebrew 或 DMG、辅助功能权限、重载 Shell,以及用 ec doctor 验证",
      },
      {
        href: "/zh/troubleshooting",
        label: "故障排查",
        description: "排查建议不出现、Shell 钩子失效和终端集成损坏的问题",
      },
    ],
  },
  {
    id: "terminals",
    title: "终端支持",
    summary:
      "所有终端都通过同一套 Shell 集成读取你输入的命令——区别在于 Easy Complete 用什么方式定位光标来摆放浮层",
    links: [
      {
        href: "/zh/terminals/ghostty",
        label: "Ghostty 自动补全指南",
        description: "Ghostty 为什么需要输入法,以及建议偏移时如何重新注册",
      },
      {
        href: "/zh/troubleshooting",
        label: "终端与输入法故障排查",
        description:
          "排查 Kitty、WezTerm、Alacritty、Zed、Otty、tmux 与 iTerm2 中的光标偏移或建议缺失",
      },
    ],
  },
  {
    id: "reference",
    title: "参考",
    summary: "应用收集什么、它与同类有何不同,以及源码在哪里",
    links: [
      {
        href: "/privacy-policy",
        label: "隐私政策与遥测(英文)",
        description: "匿名事件的完整清单,以及关闭它们的那一条命令",
      },
      {
        href: "/zh/fig-alternative",
        label: "在找 Fig 替代方案？",
        description: "了解专注、本地的补全引擎包含什么，以及它刻意省略了什么",
      },
      {
        href: GITHUB_URL,
        label: "GitHub 源码",
        description: "应用背后的 Rust crate、TypeScript 包与构建脚本",
        external: true,
      },
    ],
  },
];

const NEW_TERMINAL_NAMES_ZH = "Orca 与 Antigravity IDE";

export const homeCopyZh: HomeCopy = {
  heroHeading: "为 macOS 终端而生的自动补全",
  heroSubheading:
    "为 git、npm、docker、cargo 等数百种命令行工具补全子命令、参数和文件路径,弹窗就出现在光标旁。补全在本机生成",
  downloadCta: "下载 DMG",
  githubCta: "在 GitHub 查看",
  brewDivider: "或用 Homebrew 安装",
  copyLabel: "复制",
  copiedLabel: "已复制",
  copyErrorLabel: "重试",
  copyAriaLabel: (command) => `复制 Homebrew 安装命令:${command}`,

  marqueeLabel: "在你惯用的终端里运行",
  featuresLabel: "功能",
  featuresHeading: "补全一条命令所需的一切，多余的一概没有",
  featuresSubheading: "只做一件事并做好——没有聊天、没有 AI 调用、没有云端补全",

  whyLabel: "为什么选 Easy Complete",
  whyHeading: "刻意为之的取舍",

  terminalsLabel: "支持的终端",
  terminalsHeading: "你在哪儿敲命令,它就在哪儿",
  terminalsNewPrefix: "v2.9.0 新增:",
  terminalsBody:
    "Orca 与 Antigravity IDE 的内置终端也能用上补全,弹窗和 VS Code 里一样跟随它们的 xterm.js 光标。其余终端继续依靠首次启动时自动安装的 Shell 集成工作。",
  terminalsLinkLabel: "查看完整支持列表",
  terminalsLinkSuffix: "。",
  terminalGuideTitle: (name) => `${name} 自动补全配置指南`,
  newBadge: "新增",

  howLabel: "工作原理",
  howHeading: "三个进程,通过套接字通信",
  howSubheading:
    "用 Rust 编写,原生而轻量。每个进程只负责一件事,彼此通过 Unix 域套接字上的 Protobuf 消息协作",
  crateLabel: "crate",
  flowShellHooks: "Shell 钩子 → 当前目录 · 命令文本 · 光标",
  flowInputMethod: "输入法助手 → 光标位置(macOS)",
  flowProtobuf: "Unix 套接字上的 Protobuf",

  faqLabel: "常见问题",
  faqHeading: "安装前先看这些",

  docsLabel: "文档",
  docsHeading: "从下载到第一次补全",
  docsSubheading:
    "安装 Easy Complete、确认你的终端是否受支持、为 Ghostty 配置光标跟踪,或修复 Shell 集成——都不用翻源码仓库",
  docsCta: "浏览文档",

  ctaHeading: "别再背参数了",
  ctaSubheading: "让终端替你记住",
  ctaFootnote: "需要 macOS 13+ · Apple Silicon(ARM64) · MIT",
  ctaTagline: "一个专注的本地补全引擎,为快速的终端自动补全而生",
  features: featuresZh,
  reasons: reasonsZh,
  faqs: faqsZh,
  terminalSupport: terminalSupportZh,
  docSections: docSectionsZh,
  processes: processesZh,
};

export const docsCopyZh: DocsCopy = {
  eyebrow: "文档",
  heading: "装好它,接上终端,让它一直好用",
  intro:
    "Easy Complete 需要你做的事都在这一页:一条安装命令、一项 macOS 权限,以及一份支持列表,让你知道自己的终端走的是哪条路径",
  quickStart: "快速开始",
  installGuideCta: "完整安装指南",
  downloadCta: "下载 DMG",
  requirements: "macOS 13+ · Apple Silicon(ARM64)",
  terminalColumn: "终端",
  trackingColumn: "光标跟踪",
  notesColumn: "说明",
  newBadge: "新增",
  terminalsCalloutLead: `v2.9.0 新增 —— ${NEW_TERMINAL_NAMES_ZH}。`,
  terminalsCalloutBody:
    "Orca 与 Antigravity IDE 现已被识别为受支持的终端。它们的内置终端通过 xterm.js 光标定位跟踪,与 VS Code 走同一条路径,无需额外配置",
  docSections: docSectionsZh,
  terminalSupport: terminalSupportZh,
};

export const faqsZhExport = faqsZh;
