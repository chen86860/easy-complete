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
import { SeoJsonLd, faqSchema, guideSchema, pageHead } from "../seo.tsx";

const TITLE = "在 macOS 上为 Ghostty 启用自动补全 — Easy Complete";
const DESCRIPTION =
  "在 macOS 上用 Easy Complete 为 Ghostty 添加 IDE 风格行内自动补全：了解随附输入法如何实现像素级光标跟踪、完整安装步骤与错位排查方法。";
const ALTERNATES = [
  { locale: "en" as const, path: "/terminals/ghostty" },
  { locale: "zh-CN" as const, path: "/zh/terminals/ghostty" },
];

const FAQS_ZH = [
  {
    question: "为什么 Ghostty 需要随附输入法才能准确定位补全浮层？",
    answer:
      "Ghostty 直接使用 GPU 渲染终端画面，无法仅靠标准 macOS 辅助功能接口对外暴露实时光标坐标。Easy Complete 随附了一个极简的 IMKit 助手（EasyCompleteInputMethod.app），只做一件事：上报像素级光标位置。",
  },
  {
    question: "启用 Easy Complete 输入法会影响我平时打中文、英文或日文吗？",
    answer:
      "不会。它仅作为后台光标定位辅助注册在输入源中，不接管正常文本输入；任何时候都可以用 ec doctor 检查或用 ec uninstall 完整清理。",
  },
  {
    question: "为什么关闭 Ghostty 窗口再打开，补全还是没有生效？",
    answer:
      "macOS 只在应用进程新启动时加载刚注册的输入法。关闭窗口并不会结束 Ghostty 进程——请按 ⌘Q 彻底退出 Ghostty 后再重新打开。",
  },
];

export const Route = createFileRoute("/zh/terminals/ghostty")({
  head: () =>
    pageHead({
      title: TITLE,
      description: DESCRIPTION,
      path: "/zh/terminals/ghostty",
      locale: "zh-CN",
      alternates: ALTERNATES,
    }),
  component: ZhGhosttyPage,
});

function ZhGhosttyPage() {
  return (
    <>
      <SeoJsonLd
        data={guideSchema({
          title: TITLE,
          description: DESCRIPTION,
          path: "/zh/terminals/ghostty",
          crumbLabel: "Ghostty 自动补全",
          locale: "zh-CN",
        })}
      />
      <SeoJsonLd data={faqSchema(FAQS_ZH)} />
      <GuidePage
        eyebrow="Ghostty 自动补全"
        title="让 IDE 风格补全准确跟随 Ghostty 光标。"
        intro="Ghostty 采用原生 GPU 渲染，标准辅助功能接口无法单独拿到精确的插入点坐标。Easy Complete 将本地 Shell 钩子与随附 macOS 输入法结合，让建议浮层在 Ghostty 中始终紧贴光标。"
        locale="zh-CN"
        hrefs={{
          en: "/terminals/ghostty",
          "zh-CN": "/zh/terminals/ghostty",
        }}
      >
        <GuideCallout>
          <strong>Ghostty 最关键的一步：</strong>注册随附输入法后，务必使用{" "}
          <code className="font-mono">⌘Q</code> 彻底退出 Ghostty
          进程并重新启动。只关标签页或窗口不会让 macOS 重新加载输入法。
        </GuideCallout>

        <div className="mb-10 divide-y divide-[#1c232d] overflow-hidden rounded-[14px] border border-[#1c232d] bg-[#0d1219]">
          {[
            [
              "光标跟踪方式",
              "随附 macOS 输入法（EasyCompleteInputMethod.app）",
            ],
            ["Bundle ID", "com.mitchellh.ghostty"],
            ["支持的 Shell", "zsh、bash、fish（兼容 tmux 与 Zellij 窗格）"],
            ["系统要求", "macOS 13+，Apple Silicon（ARM64）"],
          ].map(([label, value]) => (
            <div
              key={label}
              className="grid gap-1 px-5 py-3.5 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] sm:gap-5"
            >
              <span className="font-mono text-[11px] text-[#65707d]">
                {label}
              </span>
              <span className="min-w-0 text-sm leading-[1.6] text-[#cdd6e0]">
                {value}
              </span>
            </div>
          ))}
        </div>

        <h2 className={GUIDE_HEADING}>Ghostty 集成的工作原理</h2>
        <p className={GUIDE_PARAGRAPH}>
          Easy Complete 在 Ghostty 中通过两条本地通道协同工作，并通过本地 Unix
          套接字与桌面端通信：
        </p>
        <GuideList>
          <li>
            <strong className="text-[#d6dee8]">Shell 编辑缓冲区：</strong>
            <code className="font-mono text-[#cdd6e0]">ecterm</code> 位于
            Ghostty 与你的 Shell（
            <code className="font-mono text-[#cdd6e0]">zsh</code>、
            <code className="font-mono text-[#cdd6e0]">bash</code> 或{" "}
            <code className="font-mono text-[#cdd6e0]">fish</code>
            ）之间，读取当前目录、正在输入的命令文本与光标偏移，无需修改你的
            Ghostty 配置文件。
          </li>
          <li>
            <strong className="text-[#d6dee8]">精确光标坐标：</strong>随附的
            IMKit 助手（
            <code className="font-mono text-[#cdd6e0]">
              ~/Library/Input Methods/EasyCompleteInputMethod.app
            </code>
            ）向系统上报 Ghostty 当前焦点的精确屏幕坐标，确保在分屏、多标签和外接显示器上浮层都紧贴光标。
          </li>
        </GuideList>

        <h2 className={GUIDE_HEADING}>设置 Ghostty 自动补全</h2>
        <GuideList>
          <li>
            通过 Homebrew 或 DMG{" "}
            <a
              href="/zh/install"
              className="text-(--accent) underline underline-offset-4"
            >
              安装 Easy Complete
            </a>
            ，启动应用并在「系统设置 → 隐私与安全性 → 辅助功能」中勾选授权。
          </li>
          <li>
            在首次启动引导中同意注册随附输入法（或手动执行{" "}
            <code className="font-mono text-[#cdd6e0]">
              ec integrations install input-method
            </code>
            ）。
          </li>
          <li>
            按 <code className="font-mono text-[#cdd6e0]">⌘Q</code> 彻底退出并重开
            Ghostty，再运行{" "}
            <code className="font-mono text-[#cdd6e0]">ec doctor</code>{" "}
            确认 Shell 与输入法两项均通过。
          </li>
        </GuideList>
        <pre className={GUIDE_CODE}>{`ec integrations install input-method
# 按 ⌘Q 彻底退出 Ghostty 并重新打开，然后执行：
ec doctor`}</pre>

        <h2 className={GUIDE_HEADING}>分屏、标签页、tmux 与 Zellij</h2>
        <p className={GUIDE_PARAGRAPH}>
          Ghostty 的每个分屏和标签页都运行独立的 Shell
          会话，因此建议会自动对应当前焦点窗格的工作目录与 git 仓库。如果在
          Ghostty 内使用 <code className="font-mono text-[#cdd6e0]">tmux</code>{" "}
          或 <code className="font-mono text-[#cdd6e0]">Zellij</code>
          ，请先确保 Easy Complete 已在运行再新建会话；如果是旧会话，在窗格里执行{" "}
          <code className="font-mono text-[#cdd6e0]">exec $SHELL</code> 即可。
        </p>

        <h2 className={GUIDE_HEADING}>修复 Ghostty 中的弹窗错位或缺失</h2>
        <p className={GUIDE_PARAGRAPH}>
          如果 Ghostty 或 macOS 系统升级后浮层位置偏移，请重新注册输入法、确认辅助功能权限依然勾选，并用{" "}
          <code className="font-mono text-[#cdd6e0]">⌘Q</code> 重启 Ghostty：
        </p>
        <pre className={GUIDE_CODE}>{`ec integrations install input-method
ec debug prompt-accessibility`}</pre>

        <h2 className={GUIDE_HEADING}>键盘操作</h2>
        <GuideList>
          <li>
            <code className="font-mono text-[#cdd6e0]">
              ↑ / ↓（或 ⇧⇥、⌃P / ⌃N）
            </code>{" "}
            上下切换建议。
          </li>
          <li>
            <code className="font-mono text-[#cdd6e0]">↩（Enter）</code>{" "}
            接受当前高亮的建议。
          </li>
          <li>
            <code className="font-mono text-[#cdd6e0]">⇥（Tab）</code>{" "}
            补全公共前缀，或切换到下一条建议。
          </li>
          <li>
            <code className="font-mono text-[#cdd6e0]">Esc</code> 关闭建议浮层。
          </li>
        </GuideList>

        <h2 className={GUIDE_HEADING}>Ghostty 常见问题</h2>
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
              href: "/zh/install",
              label: "在 macOS 上安装",
              description: "Homebrew 或 DMG 安装、权限授予、Shell 重载与验证。",
            },
            {
              href: "/zh/troubleshooting",
              label: "故障排查手册",
              description: "解决权限、PATH、tmux 与输入法相关问题。",
            },
            {
              href: "/zh/docs#terminals",
              label: "全部支持终端矩阵",
              description: "查看 Kitty、WezTerm、Alacritty、Zed、Otty 与 iTerm2 的说明。",
            },
            {
              href: "/zh/fig-alternative",
              label: "在找 Fig 替代方案？",
              description: "对比 Easy Complete、Amazon Q CLI、Warp 与 Inshellisense。",
            },
          ]}
        />
      </GuidePage>
    </>
  );
}
