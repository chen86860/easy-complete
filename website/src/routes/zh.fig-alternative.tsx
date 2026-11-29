import { createFileRoute } from "@tanstack/react-router";
import {
  GUIDE_CODE,
  GUIDE_HEADING,
  GUIDE_PARAGRAPH,
  GuideCallout,
  GuideList,
  GuidePage,
  RelatedGuides,
} from "../components/GuidePage.tsx";
import { DOWNLOAD_URL } from "../download.ts";
import { SeoJsonLd, faqSchema, guideSchema, pageHead } from "../seo.tsx";

const TITLE = "开源、本地运行的 macOS Fig 替代方案 — Easy Complete";
const DESCRIPTION =
  "Fig 停止服务后在寻找 macOS 终端自动补全替代品？Easy Complete 是免费、开源、完全本地运行的 Fig 替代方案，无需 AWS 账号与 AI 助手，支持 zsh、bash、fish 及 Ghostty 等 14+ 终端。";
const ALTERNATES = [
  { locale: "en" as const, path: "/fig-alternative" },
  { locale: "zh-CN" as const, path: "/zh/fig-alternative" },
];

const FAQS_ZH = [
  {
    question: "使用 Easy Complete 需要注册 AWS Builder ID 或其他云端账号吗？",
    answer:
      "不需要。与 Amazon Q Developer CLI 不同，Easy Complete 无需登录、无需账号，也不需要任何 API Key。通过 Homebrew 或 DMG 安装后即可在本地直接使用。",
  },
  {
    question: "Easy Complete 兼容原来的 Fig 补全规范（specs）吗？",
    answer:
      "兼容。Easy Complete 随应用离线打包了源自 withfig/autocomplete（MIT 协议）的数百种常用 CLI 补全规范，涵盖 git、npm、docker、cargo、kubectl、gh、pnpm 等；对于没有内置规范的工具，还可自动在本地解析 --help 输出并缓存。",
  },
  {
    question: "我必须更换自己常用的终端（如 Ghostty、Kitty、iTerm2 或 VS Code）吗？",
    answer:
      "不需要。Easy Complete 是一个独立的原生浮层应用，而不是让你替换整个终端模拟器。它支持 Ghostty、Otty、Kitty、WezTerm、Alacritty、Zed、iTerm2、Apple Terminal、VS Code、Cursor、JetBrains IDE 以及 tmux 与 Zellij。",
  },
  {
    question: "Easy Complete 会上传我输入的命令内容或历史记录吗？",
    answer:
      "不会。补全建议完全在你的 Mac 本地生成，命令文本、参数与文件路径从不上传。唯一可选的是匿名使用计数（应用打开与每日补全次数），随时可通过 ec telemetry disable 彻底关闭。",
  },
];

const COMPARISON_ROWS_ZH = [
  [
    "产品形态",
    "原生 macOS 补全浮层，适配现有终端",
    "AWS CLI + AI 编程助手套件（Fig 继任者）",
    "独立替换整个终端模拟器",
    "Node.js 伪终端，在终端内用 ANSI 绘制",
    "Zsh Shell 插件",
  ],
  [
    "账号登录要求",
    "不需要",
    "需要 AWS Builder ID / IAM",
    "可选（AI 与同步功能需登录）",
    "不需要",
    "不需要",
  ],
  [
    "AI / 云端依赖",
    "无 —— 纯本地补全引擎",
    "捆绑 AI 聊天与云端助手",
    "围绕 AI 工作流构建",
    "无",
    "无",
  ],
  [
    "保留 Ghostty / Kitty / iTerm2 / IDE",
    "支持（14+ 终端，含 tmux / Zellij）",
    "现代 GPU 终端支持有限",
    "不支持，必须切换至 Warp",
    "支持（跨平台）",
    "支持（仅限 zsh）",
  ],
  [
    "子命令与参数说明",
    "原生弹窗，带图标、参数说明与动态建议",
    "原生弹窗",
    "内置补全菜单",
    "字符界面弹窗",
    "仅灰色单行历史预测文本",
  ],
  [
    "源码与协议",
    "开源（MIT）",
    "部分开源（Apache-2.0 / MIT）",
    "闭源客户端",
    "开源（MIT）",
    "开源（MIT）",
  ],
] as const;

export const Route = createFileRoute("/zh/fig-alternative")({
  head: () =>
    pageHead({
      title: TITLE,
      description: DESCRIPTION,
      path: "/zh/fig-alternative",
      locale: "zh-CN",
      alternates: ALTERNATES,
    }),
  component: ZhFigAlternativePage,
});

function ZhFigAlternativePage() {
  return (
    <>
      <SeoJsonLd
        data={guideSchema({
          title: TITLE,
          description: DESCRIPTION,
          path: "/zh/fig-alternative",
          crumbLabel: "Fig 替代方案",
          locale: "zh-CN",
        })}
      />
      <SeoJsonLd data={faqSchema(FAQS_ZH)} />
      <GuidePage
        eyebrow="Fig 替代方案"
        title="保留 Fig 的自动补全体验，去掉云端与外围助手。"
        intro="Fig 于 2024 年 9 月 1 日停止服务，其自动补全功能被并入需要 AWS 账号登录的 Amazon Q Developer CLI。Easy Complete 延续了专注、IDE 风格的 macOS 终端补全体验——完全本地运行、开源、无需登录。"
        locale="zh-CN"
        hrefs={{ en: "/fig-alternative", "zh-CN": "/zh/fig-alternative" }}
      >
        <GuideCallout>
          Easy Complete 是独立的 MIT 协议开源项目，基于上游补全架构与 Fig
          开源补全规范演进。Fig 和 Amazon Q
          是各自权利人的商标，本项目与其不存在从属或官方关联。
        </GuideCallout>

        <h2 className={GUIDE_HEADING}>为什么开发者在寻找 Fig 替代品</h2>
        <p className={GUIDE_PARAGRAPH}>
          过去很多年里，Fig 解决了一个普通 Shell 插件难以做好的体验问题：在
          macOS 终端光标旁边弹出一个清爽的原生 IDE
          补全菜单，同时展示子命令、参数含义、动态 git 分支、npm 脚本和文件路径。
        </p>
        <p className={GUIDE_PARAGRAPH}>
          但 Fig 下线并合并到 Amazon Q Developer CLI 后，不少开发者遇到了三个难以接受的妥协：只是为了在本地补全{" "}
          <code className="font-mono text-[#cdd6e0]">git</code>{" "}
          命令却必须登录 AWS 账号；一个原本轻量的补全工具捆绑了臃肿的 AI
          聊天助手；以及对 Ghostty、Zed、Otty 等新一代 GPU 终端的光标跟踪支持不足。
        </p>
        <p className={GUIDE_PARAGRAPH}>
          Easy Complete 把整个产品收束回最初的那一件事：在你惯用的终端里，提供快速、结构化、完全本地的命令自动补全。
        </p>

        <h2 className={GUIDE_HEADING}>
          Easy Complete 与 Amazon Q CLI、Warp、Inshellisense、zsh-autosuggestions 对比
        </h2>
        <p className={GUIDE_PARAGRAPH}>
          目前在 macOS 上获取终端自动补全主要有五种路线。下表从账号要求、云端依赖、终端兼容性与实现方式做了直接对比：
        </p>

        <div className="my-9 overflow-x-auto rounded-[14px] border border-[#1c232d]">
          <table className="w-full min-w-210 border-collapse text-left text-sm">
            <thead className="border-b border-[#1c232d] bg-[#0d1219] font-mono text-xs text-[#65707d]">
              <tr>
                <th className="px-4 py-3.5">对比维度</th>
                <th className="px-4 py-3.5 text-(--accent)">Easy Complete</th>
                <th className="px-4 py-3.5">Amazon Q CLI</th>
                <th className="px-4 py-3.5">Warp</th>
                <th className="px-4 py-3.5">Inshellisense</th>
                <th className="px-4 py-3.5">zsh-autosuggestions</th>
              </tr>
            </thead>
            <tbody className="text-[#9aa4b0]">
              {COMPARISON_ROWS_ZH.map(([label, ec, q, warp, inshell, zsh]) => (
                <tr
                  key={label}
                  className="border-b border-[#141a21] last:border-b-0"
                >
                  <th className="px-4 py-3.5 font-medium text-[#cdd6e0]">
                    {label}
                  </th>
                  <td className="bg-(--accent-soft)/40 px-4 py-3.5 text-[#e6edf3]">
                    {ec}
                  </td>
                  <td className="px-4 py-3.5">{q}</td>
                  <td className="px-4 py-3.5">{warp}</td>
                  <td className="px-4 py-3.5">{inshell}</td>
                  <td className="px-4 py-3.5">{zsh}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className={GUIDE_HEADING}>Easy Complete 保留并增强了什么</h2>
        <GuideList>
          <li>
            <strong className="text-[#d6dee8]">内置数百种 CLI 补全规范：</strong>
            所有补全 spec 与图标随{" "}
            <code className="font-mono text-[#cdd6e0]">Easy Complete.app</code>{" "}
            本地打包，运行时直接从本地读取，无需等待远程下载。
          </li>
          <li>
            <strong className="text-[#d6dee8]">
              未收录命令自动解析 <code className="font-mono">--help</code>：
            </strong>
            遇到没有专门 spec 的本地 CLI 或脚本时，Easy Complete 会在本地读取其{" "}
            <code className="font-mono text-[#cdd6e0]">--help</code>{" "}
            输出并生成缓存，减少空白期。
          </li>
          <li>
            <strong className="text-[#d6dee8]">适配新一代 macOS 终端：</strong>
            在 iTerm2、Apple Terminal、VS Code、Cursor、Windsurf、Trae、Kiro、Orca、Antigravity
            IDE 和 ChatGPT (Codex) 中开箱即用；在 Ghostty、Kitty、WezTerm、Alacritty、Otty、Zed
            和 JetBrains IDE 中通过随附 macOS 输入法实现像素级光标定位。
          </li>
          <li>
            <strong className="text-[#d6dee8]">应用未启动时自动静默退让：</strong>
            如果桌面端没有运行，Shell 钩子会自动跳过接管，让 VS Code Terminal
            Suggest 和 Otty 保留各自的原生补全，互不冲突。
          </li>
          <li>
            <strong className="text-[#d6dee8]">轻量 Rust 多进程架构：</strong>
            由 <code className="font-mono text-[#cdd6e0]">easy-complete</code>、
            <code className="font-mono text-[#cdd6e0]">ecterm</code> 和{" "}
            <code className="font-mono text-[#cdd6e0]">ec</code>{" "}
            三个进程通过本地 Unix 套接字和 Protobuf 协作，浮层和设置面板 WebView
            按需创建并在空闲后自动释放内存。
          </li>
        </GuideList>

        <h2 className={GUIDE_HEADING}>刻意不包含什么</h2>
        <p className={GUIDE_PARAGRAPH}>
          Easy Complete 不是 AI 编程代理，也不是终端聊天侧边栏或云同步平台。它不要求注册账号，也不会把你的按键发往大模型。唯一可选的是匿名统计计数（应用启动、安装/更新与每日补全次数，绝不包含命令文本或路径），一条命令即可完全关闭：
        </p>
        <pre className={GUIDE_CODE}>ec telemetry disable</pre>

        <h2 className={GUIDE_HEADING}>从 Fig 或 Amazon Q CLI 迁移步骤</h2>
        <p className={GUIDE_PARAGRAPH}>
          在同一个 Shell 中同时保留两套 PTY 补全工具会导致提示符钩子重复和浮层冲突。安装前请先检查{" "}
          <code className="font-mono text-[#cdd6e0]">~/.zshrc</code>、
          <code className="font-mono text-[#cdd6e0]">~/.bashrc</code> 或{" "}
          <code className="font-mono text-[#cdd6e0]">
            ~/.config/fish/config.fish
          </code>
          ，移除旧版 <code className="font-mono text-[#cdd6e0]">fig</code> 或{" "}
          <code className="font-mono text-[#cdd6e0]">q</code> 的 pre/post
          集成块，然后按以下三步完成切换：
        </p>
        <pre className={GUIDE_CODE}>{`# 1. 使用 Homebrew 安装 Easy Complete
brew install chen86860/tap/easy-complete

# 2. 启动应用并授予辅助功能权限
open -a "Easy Complete"

# 3. 重载 Shell 并运行自检
exec $SHELL
ec doctor`}</pre>

        <h2 className={GUIDE_HEADING}>常见问题</h2>
        <div className="my-6 divide-y divide-[#1c232d] border-y border-[#1c232d]">
          {FAQS_ZH.map((faq) => (
            <div key={faq.question} className="py-5">
              <h3 className="m-0 mb-2 text-[17px] font-semibold text-[#e6edf3]">
                {faq.question}
              </h3>
              <p className="m-0 text-[15px] leading-[1.7] text-[#9aa4b0]">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-8">
          <a
            href={DOWNLOAD_URL}
            className="inline-flex rounded-[10px] bg-(--accent) px-5 py-3 font-semibold text-[#06140a] transition hover:brightness-110"
          >
            免费下载 macOS 版（ARM64）
          </a>
        </p>

        <RelatedGuides
          locale="zh-CN"
          links={[
            {
              href: "/zh/install",
              label: "在 macOS 上安装 Easy Complete",
              description: "Homebrew 或 DMG 安装、Shell 配置、辅助功能授权与 ec doctor 验证。",
            },
            {
              href: "/zh/terminals/ghostty",
              label: "在 Ghostty 中使用",
              description: "了解随附输入法如何精准跟踪 Ghostty 光标。",
            },
            {
              href: "/zh/troubleshooting",
              label: "故障排查手册",
              description: "解决建议不显示、PATH 缺失或浮层错位问题。",
            },
            {
              href: "/zh/docs",
              label: "查看全部文档与终端支持矩阵",
              description: "确认每个终端走的是辅助功能、xterm.js 还是输入法路径。",
            },
          ]}
        />
      </GuidePage>
    </>
  );
}
