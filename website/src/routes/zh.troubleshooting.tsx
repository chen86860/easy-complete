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

const TITLE = "修复 macOS 终端自动补全问题 — Easy Complete 故障排查";
const DESCRIPTION =
  "排查 Easy Complete 在 macOS 上不显示建议或浮层错位的完整手册：辅助功能权限、Shell 钩子、Ghostty/Kitty/WezTerm/Alacritty/Zed 输入法、tmux、PATH 配置与 ec doctor 诊断。";
const ALTERNATES = [
  { locale: "en" as const, path: "/troubleshooting" },
  { locale: "zh-CN" as const, path: "/zh/troubleshooting" },
];

const FAQS_ZH = [
  {
    question: "为什么新开的终端窗口有补全，之前已经打开的窗口没有？",
    answer:
      "Easy Complete 会在 Shell 启动的那一刻决定是否接入补全。如果在启动 Easy Complete 之前终端标签页或 tmux 会话就已经打开，请新开一个标签页，或在当前窗格内运行 exec $SHELL 重载 Shell。",
  },
  {
    question: "为什么在 Ghostty、Kitty、WezTerm、Alacritty、Zed 或 Otty 中弹窗错位或不跟随光标？",
    answer:
      "这些终端依赖随附的 macOS 输入法获取像素级光标坐标。运行 ec integrations install input-method 重新注册，然后必须用 ⌘Q 彻底退出终端进程（仅关闭窗口无效）再重新打开。",
  },
  {
    question: "为什么应用升级后突然不再弹出补全建议？",
    answer:
      "macOS 在应用包替换后偶尔会使原有的辅助功能授权失效。请前往「系统设置 → 隐私与安全性 → 辅助功能」将 Easy Complete 取消勾选后重新勾选（或移除后重新添加），也可运行 ec debug prompt-accessibility。",
  },
  {
    question: "如何为某个特定 CLI 关闭补全，或关闭 --help 自动回退？",
    answer:
      "可以通过 ec settings autocomplete.disableForCommands 屏蔽指定命令，或设置 autocomplete.helpFallback 为 false 关闭未收录命令的本地 --help 解析。",
  },
];

export const Route = createFileRoute("/zh/troubleshooting")({
  head: () =>
    pageHead({
      title: TITLE,
      description: DESCRIPTION,
      path: "/zh/troubleshooting",
      locale: "zh-CN",
      alternates: ALTERNATES,
    }),
  component: ZhTroubleshootingPage,
});

function ZhTroubleshootingPage() {
  return (
    <>
      <SeoJsonLd
        data={guideSchema({
          title: TITLE,
          description: DESCRIPTION,
          path: "/zh/troubleshooting",
          crumbLabel: "故障排查",
          locale: "zh-CN",
        })}
      />
      <SeoJsonLd data={faqSchema(FAQS_ZH)} />
      <GuidePage
        eyebrow="故障排查"
        title="建议消失时，先运行 ec doctor。"
        intro="绝大多数 macOS 终端自动补全问题都来自四类原因：辅助功能权限状态、在应用启动前就已打开的旧 Shell、需要重新注册的随附输入法，或 ~/.local/bin 不在 PATH 中。"
        locale="zh-CN"
        hrefs={{ en: "/troubleshooting", "zh-CN": "/zh/troubleshooting" }}
      >
        <GuideCallout>
          动手改配置前先运行 <code className="font-mono">ec doctor</code>
          。它会逐项检查辅助功能权限、Shell 钩子、桌面端连接与输入法状态，直接告诉你哪一环出了问题。
        </GuideCallout>
        <pre className={GUIDE_CODE}>{`ec doctor        # 运行内置健康检查
ec diagnostic    # 输出完整环境与集成快照
ec issue         # 生成预填诊断信息的 GitHub Issue`}</pre>

        <h2 className={GUIDE_HEADING}>1. 完全没有补全建议弹出</h2>
        <p className={GUIDE_PARAGRAPH}>
          按以下顺序排查，绝大多数情况在第 3 步前即可恢复：
        </p>
        <GuideList>
          <li>
            <strong className="text-[#d6dee8]">确认 Easy Complete 正在运行：</strong>
            检查 macOS 顶部菜单栏是否有 Easy Complete
            图标。桌面端未启动时，Shell 钩子会主动静默退让，把补全控制权留给 VS
            Code 或 Otty。
          </li>
          <li>
            <strong className="text-[#d6dee8]">检查辅助功能权限：</strong>
            打开{" "}
            <code className="font-mono text-[#cdd6e0]">
              系统设置 → 隐私与安全性 → 辅助功能
            </code>
            ，确认 Easy Complete 已开启。如果你刚升级过应用，建议先关闭再重新打开（或移除后重新添加）。
          </li>
          <li>
            <strong className="text-[#d6dee8]">启动新的 Shell 会话：</strong>
            在 Easy Complete 启动前已经打开的终端窗口整个生命周期都不会被接管。运行{" "}
            <code className="font-mono text-[#cdd6e0]">exec $SHELL</code>{" "}
            或新开窗口后，输入{" "}
            <code className="font-mono text-[#cdd6e0]">git </code> 或{" "}
            <code className="font-mono text-[#cdd6e0]">npm </code> 测试。
          </li>
        </GuideList>
        <pre className={GUIDE_CODE}>{`ec debug prompt-accessibility
exec $SHELL
ec doctor`}</pre>

        <h2 className={GUIDE_HEADING}>
          2. Ghostty、Kitty、WezTerm、Alacritty、Zed 或 Otty 中浮层错位或不显示
        </h2>
        <p className={GUIDE_PARAGRAPH}>
          GPU 渲染与自定义绘制终端通常不通过标准辅助功能路径暴露光标位置。Easy
          Complete 随应用打包了专用 macOS 输入法（
          <code className="font-mono text-[#cdd6e0]">
            EasyCompleteInputMethod.app
          </code>
          ），专门用于提供像素级精确的光标坐标。
        </p>
        <p className={GUIDE_PARAGRAPH}>
          如果弹窗漂移到角落或在终端升级后失灵，请重新注册输入法，并且{" "}
          <strong className="text-[#d6dee8]">必须使用 ⌘Q 彻底退出终端进程</strong>
          （对于 Kitty、WezTerm 这类单进程终端，只关窗口不会触发 macOS 重载输入法）：
        </p>
        <pre className={GUIDE_CODE}>{`ec integrations install input-method
# 随后使用 ⌘Q 彻底退出终端并重新打开`}</pre>
        <p className={GUIDE_PARAGRAPH}>
          注意：<strong className="text-[#d6dee8]">iTerm2</strong> 和{" "}
          <strong className="text-[#d6dee8]">Apple Terminal</strong>{" "}
          不走输入法路径；如果在这两个终端里异常，应检查辅助功能权限而不是重装输入法。
        </p>

        <h2 className={GUIDE_HEADING}>3. 在 tmux 或 Zellij 里没有补全</h2>
        <p className={GUIDE_PARAGRAPH}>
          Easy Complete 会接入复用器每个窗格内部的 Shell。如果你重新 attach
          了一个在 Easy Complete 启动之前就已经创建的{" "}
          <code className="font-mono text-[#cdd6e0]">tmux</code> 或{" "}
          <code className="font-mono text-[#cdd6e0]">Zellij</code>{" "}
          会话，那些旧窗格中的 Shell 并未被{" "}
          <code className="font-mono text-[#cdd6e0]">ecterm</code> 包装。
        </p>
        <p className={GUIDE_PARAGRAPH}>
          确认 Easy Complete 已在菜单栏运行后，在会话中新开一个窗口或重载当前窗格 Shell：
        </p>
        <pre className={GUIDE_CODE}>{`tmux new-window
# 或在当前窗格内直接重载：
exec $SHELL`}</pre>
        <p className={GUIDE_PARAGRAPH}>
          对于 <strong className="text-[#d6dee8]">WezTerm</strong> 的 SSH
          多路复用域，补全由远端运行的 Shell 驱动，因此远端窗格需要远端环境也安装了对应的
          Shell 集成才能获得完整命令树补全。
        </p>

        <h2 className={GUIDE_HEADING}>4. 终端提示找不到 ec 命令</h2>
        <p className={GUIDE_PARAGRAPH}>
          首次启动会把{" "}
          <code className="font-mono text-[#cdd6e0]">ec</code> 和{" "}
          <code className="font-mono text-[#cdd6e0]">ecterm</code> 安装在{" "}
          <code className="font-mono text-[#cdd6e0]">~/.local/bin</code>
          。确认该目录已在你的{" "}
          <code className="font-mono text-[#cdd6e0]">PATH</code> 中并重载 Shell：
        </p>
        <pre className={GUIDE_CODE}>{`echo "$PATH"
command -v ec

# 如缺失，添加到 ~/.zshrc 或 ~/.bashrc：
export PATH="$HOME/.local/bin:$PATH"

# fish 用户：
fish_add_path ~/.local/bin`}</pre>

        <h2 className={GUIDE_HEADING}>
          5. 与 Otty、iTerm2、VS Code 自带补全的共存说明
        </h2>
        <GuideList>
          <li>
            <strong className="text-[#d6dee8]">Otty：</strong>Easy Complete
            会保留 Otty 写在{" "}
            <code className="font-mono text-[#cdd6e0]">~/.bashrc</code> 或{" "}
            <code className="font-mono text-[#cdd6e0]">~/.zshrc</code>{" "}
            末尾的集成块。建议先启动 Easy Complete 再打开 Otty。
          </li>
          <li>
            <strong className="text-[#d6dee8]">iTerm2：</strong>Easy Complete
            的提示符钩子为增量式，可与 iTerm2 Shell Integration 及{" "}
            <code className="font-mono text-[#cdd6e0]">tmux -CC</code> 模式共存。
          </li>
          <li>
            <strong className="text-[#d6dee8]">VS Code / Cursor / Zed：</strong>
            Easy Complete 只作用于集成终端面板，不会影响编辑器代码补全；退出
            Easy Complete 后，VS Code 原生 Terminal Suggest 会自动恢复接管。
          </li>
        </GuideList>

        <h2 className={GUIDE_HEADING}>6. 某个 CLI 缺少补全或想屏蔽特定命令</h2>
        <p className={GUIDE_PARAGRAPH}>
          Easy Complete 本地打包了数百种 CLI 规范，并对非系统目录的第三方 CLI
          提供本地 <code className="font-mono text-[#cdd6e0]">--help</code>{" "}
          自动回退解析。你可以用 CLI 查看或修改相关设置：
        </p>
        <pre className={GUIDE_CODE}>{`ec settings list
ec settings autocomplete.helpFallback false
ec settings autocomplete.disableForCommands '["my-cli"]'`}</pre>

        <h2 className={GUIDE_HEADING}>7. 提交 Issue 前收集诊断信息</h2>
        <p className={GUIDE_PARAGRAPH}>
          如果 <code className="font-mono text-[#cdd6e0]">ec doctor</code>{" "}
          仍未定位到原因，可导出完整的环境与集成快照；公开分享前请先检查并移除任何不愿透露的本地路径或变量：
        </p>
        <pre className={GUIDE_CODE}>{`ec diagnostic
ec issue`}</pre>

        <h2 className={GUIDE_HEADING}>排查常见问题</h2>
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
              label: "重新核对安装步骤",
              description: "逐项确认首次运行、PATH 与辅助功能授权。",
            },
            {
              href: "/zh/terminals/ghostty",
              label: "Ghostty 配置指南",
              description: "深入了解随附输入法的注册与光标定位。",
            },
            {
              href: "/zh/docs#terminals",
              label: "查看全部支持终端",
              description: "确认每个终端走的是哪条光标跟踪路径。",
            },
            {
              href: "/zh/fig-alternative",
              label: "从 Fig 或 Amazon Q 迁移？",
              description: "清理旧版 Shell 钩子，避免补全冲突。",
            },
          ]}
        />
      </GuidePage>
    </>
  );
}
