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

const TITLE = "在 macOS 上安装 Easy Complete — 终端自动补全";
const DESCRIPTION =
  "在 Apple Silicon Mac 上安装 Easy Complete 的完整指南：Homebrew 或 DMG 安装、zsh/bash/fish Shell 集成说明、辅助功能权限、ec doctor 验证与彻底卸载步骤。";

const ALTERNATES = [
  { locale: "en" as const, path: "/install" },
  { locale: "zh-CN" as const, path: "/zh/install" },
];

const FAQS_ZH = [
  {
    question: "Easy Complete 支持 Intel 芯片的 Mac 吗？",
    answer:
      "目前官方发布的 DMG 与 Homebrew Cask 仅提供 Apple Silicon（ARM64）版本，需要 macOS 13（Ventura）或更高版本。Intel 用户需要从源码在本地自行构建。",
  },
  {
    question: "安装和首次启动会改动系统里的哪些文件？",
    answer:
      "首次启动会将 ec 与 ecterm 安装到 ~/.local/bin，向你的 Shell 配置文件（~/.zshrc、~/.bashrc 或 ~/.config/fish/config.fish）写入 pre/post 集成块，并在检测到 Ghostty 等终端时将随附输入法注册到 ~/Library/Input Methods/EasyCompleteInputMethod.app。",
  },
  {
    question: "如何彻底卸载 Easy Complete？",
    answer:
      "运行 ec uninstall 后再执行 exec $SHELL。该命令会清理 Shell 钩子、命令行工具、随附输入法、登录自启项、偏好设置、缓存与应用本体；v2.9.0 及以上版本还会自动清理 Homebrew Cask 记录。",
  },
];

export const Route = createFileRoute("/zh/install")({
  head: () =>
    pageHead({
      title: TITLE,
      description: DESCRIPTION,
      path: "/zh/install",
      locale: "zh-CN",
      alternates: ALTERNATES,
    }),
  component: ZhInstallPage,
});

function ZhInstallPage() {
  return (
    <>
      <SeoJsonLd
        data={guideSchema({
          title: TITLE,
          description: DESCRIPTION,
          path: "/zh/install",
          crumbLabel: "安装指南",
          locale: "zh-CN",
        })}
      />
      <SeoJsonLd data={faqSchema(FAQS_ZH)} />
      <GuidePage
        eyebrow="安装指南"
        title="五分钟装好终端自动补全。"
        intro="Easy Complete 在 Apple Silicon Mac 上本地运行，支持 zsh、bash 与 fish。安装已签名应用、批准一项 macOS 权限、重载 Shell，并用 ec doctor 确认状态即可开始使用。"
        locale="zh-CN"
        hrefs={{ en: "/install", "zh-CN": "/zh/install" }}
      >
        <GuideCallout>
          <strong>系统要求：</strong>macOS 13（Ventura）或更高版本、Apple
          Silicon 机型（M1 及以上），以及{" "}
          <code className="font-mono">zsh</code>、
          <code className="font-mono">bash</code> 或{" "}
          <code className="font-mono">fish</code>。Homebrew Cask 与 DMG
          均已通过 Apple 开发者签名与公证。
        </GuideCallout>

        <h2 className={GUIDE_HEADING}>1. 通过 Homebrew 或 DMG 安装</h2>
        <p className={GUIDE_PARAGRAPH}>
          推荐使用 Homebrew 安装，后续升级与管理最省心，tap 会自动添加：
        </p>
        <pre className={GUIDE_CODE}>
          brew install chen86860/tap/easy-complete
        </pre>
        <p className={GUIDE_PARAGRAPH}>
          如果你想手动安装，可以从 GitHub Releases 下载最新签名版 ARM64
          DMG，打开后将{" "}
          <strong className="text-[#d6dee8]">Easy Complete.app</strong> 拖入{" "}
          <code className="font-mono text-[#cdd6e0]">/Applications</code>{" "}
          文件夹。
        </p>
        <p className="mb-8">
          <a
            href={DOWNLOAD_URL}
            className="inline-flex rounded-[10px] bg-(--accent) px-5 py-3 font-semibold text-[#06140a] transition hover:brightness-110"
          >
            改为下载 ARM64 版 DMG
          </a>
        </p>

        <h2 className={GUIDE_HEADING}>
          2. 启动 Easy Complete（以及首次启动做了什么）
        </h2>
        <p className={GUIDE_PARAGRAPH}>
          从 <code className="font-mono text-[#cdd6e0]">/Applications</code>{" "}
          打开 <strong className="text-[#d6dee8]">Easy Complete</strong>
          。引导流程会自动在本地完成三项配置：
        </p>
        <GuideList>
          <li>
            <strong className="text-[#d6dee8]">安装 CLI 与 PTY 程序：</strong>
            将 <code className="font-mono text-[#cdd6e0]">ec</code> 和{" "}
            <code className="font-mono text-[#cdd6e0]">ecterm</code> 放入{" "}
            <code className="font-mono text-[#cdd6e0]">~/.local/bin</code>。
          </li>
          <li>
            <strong className="text-[#d6dee8]">写入 Shell 集成：</strong>向{" "}
            <code className="font-mono text-[#cdd6e0]">zsh</code>、
            <code className="font-mono text-[#cdd6e0]">bash</code> 或{" "}
            <code className="font-mono text-[#cdd6e0]">fish</code>{" "}
            配置文件写入轻量的 pre/post 钩子。当 Easy Complete
            未运行时，钩子会自动静默退让，不会干扰 VS Code 或 Otty 自带补全。
          </li>
          <li>
            <strong className="text-[#d6dee8]">
              注册随附输入法（按需）：
            </strong>
            如果本机装有 Ghostty、Kitty、WezTerm、Alacritty、Otty、Zed 或
            JetBrains IDE，引导界面会提示启用{" "}
            <code className="font-mono text-[#cdd6e0]">
              EasyCompleteInputMethod.app
            </code>
            ，让补全弹窗准确跟随光标。
          </li>
        </GuideList>
        <p className={GUIDE_PARAGRAPH}>
          如需开机自启，可在菜单栏图标的「设置」中开启（基于 macOS 原生{" "}
          <code className="font-mono text-[#cdd6e0]">SMAppService</code> 管理）。
        </p>

        <h2 className={GUIDE_HEADING}>3. 授予辅助功能权限</h2>
        <p className={GUIDE_PARAGRAPH}>
          macOS 要求授予辅助功能权限，Easy Complete
          才能识别当前聚焦的终端窗口并将原生建议弹窗定位在光标旁。请在以下位置勾选{" "}
          <strong className="text-[#d6dee8]">Easy Complete</strong>：
        </p>
        <pre className={GUIDE_CODE}>系统设置 → 隐私与安全性 → 辅助功能</pre>
        <p className={GUIDE_PARAGRAPH}>
          如果没有自动弹出授权提示，可在终端中手动触发：
        </p>
        <pre className={GUIDE_CODE}>ec debug prompt-accessibility</pre>

        <h2 className={GUIDE_HEADING}>4. 重载 Shell（GPU 终端需完全重启）</h2>
        <p className={GUIDE_PARAGRAPH}>
          在 Easy Complete 启动之前就已经打开的终端窗口不会自动接入集成。请新开一个终端窗口，或在当前窗口中重载 Shell：
        </p>
        <pre className={GUIDE_CODE}>{`# 适用于 zsh、bash 与 fish
exec $SHELL`}</pre>
        <p className={GUIDE_PARAGRAPH}>
          确保 <code className="font-mono text-[#cdd6e0]">~/.local/bin</code>{" "}
          已加入 <code className="font-mono text-[#cdd6e0]">PATH</code>，这样在任意目录都能直接运行{" "}
          <code className="font-mono text-[#cdd6e0]">ec</code>：
        </p>
        <pre className={GUIDE_CODE}>{`# zsh (~/.zshrc) 或 bash (~/.bashrc)
export PATH="$HOME/.local/bin:$PATH"

# fish (~/.config/fish/config.fish)
fish_add_path ~/.local/bin`}</pre>
        <p className={GUIDE_PARAGRAPH}>
          如果你使用 <strong className="text-[#d6dee8]">Ghostty</strong>、
          <strong className="text-[#d6dee8]">Kitty</strong>、
          <strong className="text-[#d6dee8]">WezTerm</strong>、
          <strong className="text-[#d6dee8]">Alacritty</strong>、
          <strong className="text-[#d6dee8]">Otty</strong> 或{" "}
          <strong className="text-[#d6dee8]">Zed</strong>，请用{" "}
          <code className="font-mono text-[#cdd6e0]">⌘Q</code>{" "}
          彻底退出终端进程再重新打开一次——macOS 只在进程新启动时加载刚注册的输入法。
        </p>

        <h2 className={GUIDE_HEADING}>5. 用 ec doctor 验证并上手快捷键</h2>
        <p className={GUIDE_PARAGRAPH}>
          运行内置体检命令，它会分别检查辅助功能权限、Shell 钩子、桌面端连接与输入法状态：
        </p>
        <pre className={GUIDE_CODE}>{`ec doctor
# 随后输入 "git " 或 "docker "，确认光标旁弹出建议窗口`}</pre>

        <div className="my-8 overflow-x-auto rounded-[14px] border border-[#1c232d]">
          <table className="w-full min-w-130 border-collapse text-left text-sm">
            <thead className="border-b border-[#1c232d] bg-[#0d1219] font-mono text-xs text-[#65707d]">
              <tr>
                <th className="px-5 py-3.5">快捷键</th>
                <th className="px-5 py-3.5">操作</th>
              </tr>
            </thead>
            <tbody className="text-[#9aa4b0]">
              {[
                ["↑ / ↓（或 ⇧⇥、⌃P / ⌃N）", "上下切换建议项"],
                ["↩（Enter）", "确认并补全当前高亮项"],
                ["⇥（Tab）", "补全公共前缀，或切换到下一条建议"],
                ["Esc", "关闭建议浮层"],
              ].map(([key, action]) => (
                <tr
                  key={key}
                  className="border-b border-[#141a21] last:border-b-0"
                >
                  <th className="px-5 py-3.5 font-mono text-[#cdd6e0]">{key}</th>
                  <td className="px-5 py-3.5">{action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className={GUIDE_HEADING}>升级与彻底卸载</h2>
        <p className={GUIDE_PARAGRAPH}>
          应用内置 Sparkle 自动更新，也可运行{" "}
          <code className="font-mono text-[#cdd6e0]">ec update</code> 或{" "}
          <code className="font-mono text-[#cdd6e0]">
            brew upgrade --cask easy-complete
          </code>
          。如需彻底卸载并清理全部 Shell 钩子、CLI、随附输入法、开机自启项、权限和缓存，执行：
        </p>
        <pre className={GUIDE_CODE}>{`ec uninstall
exec $SHELL

# 仅当 brew list --cask 仍显示 easy-complete（v2.8.0 及更早版本）时执行：
brew uninstall --zap --cask chen86860/tap/easy-complete`}</pre>

        <h2 className={GUIDE_HEADING}>从源码构建</h2>
        <p className={GUIDE_PARAGRAPH}>
          开发者也可以从开源仓库直接构建出相同的本地{" "}
          <code className="font-mono text-[#cdd6e0]">.app</code>：
        </p>
        <pre className={GUIDE_CODE}>{`git clone https://github.com/chen86860/easy-complete.git
cd easy-complete
./scripts/install.sh
exec $SHELL`}</pre>

        <h2 className={GUIDE_HEADING}>安装常见问题</h2>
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

        <RelatedGuides
          locale="zh-CN"
          links={[
            {
              href: "/zh/terminals/ghostty",
              label: "Ghostty 配置指南",
              description: "了解输入法光标跟踪如何在 Ghostty 中工作。",
            },
            {
              href: "/zh/troubleshooting",
              label: "故障排查手册",
              description: "排查权限、Shell 钩子与终端集成问题。",
            },
            {
              href: "/zh/fig-alternative",
              label: "从 Fig 或 Amazon Q 迁移？",
              description: "查看同类工具对比与旧钩子清理步骤。",
            },
            {
              href: "/zh/docs#terminals",
              label: "终端支持列表",
              description: "查看各终端对应的光标定位方式与注意事项。",
            },
          ]}
        />
      </GuidePage>
    </>
  );
}
