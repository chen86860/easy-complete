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

const TITLE = "Open-Source Fig Alternative for macOS — Easy Complete";
const DESCRIPTION =
  "Looking for a Fig alternative after Fig shut down? Easy Complete is a free, open-source, local-first macOS terminal autocomplete app for zsh, bash, and fish — no AWS account or AI bundle.";
const ALTERNATES = [
  { locale: "en" as const, path: "/fig-alternative" },
  { locale: "zh-CN" as const, path: "/zh/fig-alternative" },
];

const FAQS = [
  {
    question: "Does Easy Complete require an AWS Builder ID or any cloud account?",
    answer:
      "No. Unlike Amazon Q Developer CLI, Easy Complete requires no login, no account, and no cloud API key. Install it with Homebrew or the DMG and completions start working locally right away.",
  },
  {
    question: "Is Easy Complete compatible with Fig's completion specs?",
    answer:
      "Yes. Easy Complete bundles hundreds of MIT-licensed CLI completion specs originating from withfig/autocomplete (git, npm, docker, cargo, kubectl, gh, pnpm, and more) and falls back to parsing --help output locally for CLIs without a dedicated spec.",
  },
  {
    question: "Can I keep using Ghostty, Kitty, iTerm2, or VS Code instead of switching terminals?",
    answer:
      "Yes. Easy Complete is a native overlay app rather than a replacement terminal emulator. It works across Ghostty, Otty, Kitty, WezTerm, Alacritty, Zed, iTerm2, Apple Terminal, VS Code, Cursor, JetBrains IDEs, tmux, and Zellij.",
  },
  {
    question: "Does Easy Complete send my terminal commands or history to a server?",
    answer:
      "No. Completions are computed locally on your Mac. Command text, file paths, and completion selections are never uploaded. Optional anonymous usage counters (app opens and daily completion counts) can be turned off with ec telemetry disable.",
  },
];

const COMPARISON_ROWS = [
  [
    "What it is",
    "Native macOS overlay for your existing terminal",
    "AWS CLI + AI assistant suite (Fig successor)",
    "Full replacement terminal emulator",
    "Node.js PTY wrapper rendering inline ANSI",
    "Zsh shell plugin",
  ],
  [
    "Account required",
    "None",
    "AWS Builder ID / IAM Identity Center",
    "Optional (required for AI / sync)",
    "None",
    "None",
  ],
  [
    "AI / cloud dependency",
    "None — local completion engine only",
    "Bundled AI chat & cloud assistant",
    "Built around AI workflows",
    "None",
    "None",
  ],
  [
    "Keep Ghostty / Kitty / iTerm2 / IDE",
    "Yes (14+ terminals, tmux, Zellij)",
    "Limited macOS terminal support",
    "No — must switch to Warp",
    "Yes (cross-platform)",
    "Yes (zsh only)",
  ],
  [
    "Subcommand & flag descriptions",
    "Rich native popup with icons & descriptions",
    "Native popup",
    "Built-in completions menu",
    "Terminal-drawn popup",
    "Single gray history ghost text only",
  ],
  [
    "Source & license",
    "Open source (MIT)",
    "Partially open source (Apache-2.0 / MIT)",
    "Proprietary client",
    "Open source (MIT)",
    "Open source (MIT)",
  ],
] as const;

export const Route = createFileRoute("/fig-alternative")({
  head: () =>
    pageHead({
      title: TITLE,
      description: DESCRIPTION,
      path: "/fig-alternative",
      alternates: ALTERNATES,
    }),
  component: FigAlternativePage,
});

function FigAlternativePage() {
  return (
    <>
      <SeoJsonLd
        data={guideSchema({
          title: TITLE,
          description: DESCRIPTION,
          path: "/fig-alternative",
          crumbLabel: "Fig alternative",
        })}
      />
      <SeoJsonLd data={faqSchema(FAQS)} />
      <GuidePage
        eyebrow="Fig alternative"
        title="The Fig autocomplete workflow, without the cloud assistant around it."
        intro="Fig shut down on September 1, 2024, and folded its autocomplete into Amazon Q Developer CLI behind an AWS sign-in. Easy Complete keeps the focused, IDE-style macOS terminal autocomplete experience — fully local, open source, and account-free."
        hrefs={{ en: "/fig-alternative", "zh-CN": "/zh/fig-alternative" }}
      >
        <GuideCallout>
          Easy Complete is an independent MIT-licensed open-source project built
          on the upstream completion architecture and Fig&apos;s open-source
          spec format. Fig and Amazon Q are trademarks of their respective
          owners; no affiliation is implied.
        </GuideCallout>

        <h2 className={GUIDE_HEADING}>Why developers look for a Fig alternative</h2>
        <p className={GUIDE_PARAGRAPH}>
          For years, Fig solved one stubborn macOS terminal problem better than
          any shell plugin: it floated a crisp, native IDE completion menu right
          next to your terminal cursor, complete with subcommands, flag
          descriptions, dynamic git branches, npm scripts, and file paths.
        </p>
        <p className={GUIDE_PARAGRAPH}>
          After Fig was sunset and merged into Amazon Q Developer CLI, many
          developers ran into three compromises they did not want: mandatory AWS
          account authentication just to autocomplete local{" "}
          <code className="font-mono text-[#cdd6e0]">git</code> flags, a heavy
          AI chat assistant bundled alongside a simple completion engine, and
          limited tracking in newer GPU-accelerated terminals like Ghostty and
          Zed.
        </p>
        <p className={GUIDE_PARAGRAPH}>
          Easy Complete strips the workflow back to the single job you installed
          Fig for: fast, structured, local autocomplete inside the terminal you
          already love.
        </p>

        <h2 className={GUIDE_HEADING}>
          How Easy Complete compares to Amazon Q CLI, Warp, Inshellisense, and
          zsh-autosuggestions
        </h2>
        <p className={GUIDE_PARAGRAPH}>
          There are several ways to get terminal completions on macOS today. The
          table below compares the five most common options across privacy,
          account requirements, terminal compatibility, and architecture:
        </p>

        <div className="my-9 overflow-x-auto rounded-[14px] border border-[#1c232d]">
          <table className="w-full min-w-210 border-collapse text-left text-sm">
            <thead className="border-b border-[#1c232d] bg-[#0d1219] font-mono text-xs text-[#65707d]">
              <tr>
                <th className="px-4 py-3.5">Dimension</th>
                <th className="px-4 py-3.5 text-(--accent)">Easy Complete</th>
                <th className="px-4 py-3.5">Amazon Q CLI</th>
                <th className="px-4 py-3.5">Warp</th>
                <th className="px-4 py-3.5">Inshellisense</th>
                <th className="px-4 py-3.5">zsh-autosuggestions</th>
              </tr>
            </thead>
            <tbody className="text-[#9aa4b0]">
              {COMPARISON_ROWS.map(([label, ec, q, warp, inshell, zsh]) => (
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

        <h2 className={GUIDE_HEADING}>What Easy Complete keeps — and improves</h2>
        <GuideList>
          <li>
            <strong className="text-[#d6dee8]">
              Hundreds of bundled CLI specs:
            </strong>{" "}
            Completion specs and icons are packaged directly inside{" "}
            <code className="font-mono text-[#cdd6e0]">Easy Complete.app</code>{" "}
            and served locally — no runtime spec server to wait on.
          </li>
          <li>
            <strong className="text-[#d6dee8]">
              Automatic <code className="font-mono">--help</code> fallback:
            </strong>{" "}
            When you run a local CLI or script that does not ship a dedicated
            spec, Easy Complete can parse its{" "}
            <code className="font-mono text-[#cdd6e0]">--help</code> output
            locally and cache the generated spec on disk.
          </li>
          <li>
            <strong className="text-[#d6dee8]">
              Modern macOS terminal support:
            </strong>{" "}
            Works out of the box in iTerm2, Apple Terminal, VS Code, Cursor,
            Windsurf, Trae, Kiro, Orca, Antigravity IDE, and ChatGPT (Codex),
            and uses a bundled macOS input method for pixel-accurate caret
            tracking in Ghostty, Kitty, WezTerm, Alacritty, Otty, Zed, and
            JetBrains IDEs.
          </li>
          <li>
            <strong className="text-[#d6dee8]">
              Stands down cleanly when closed:
            </strong>{" "}
            If the desktop app is not running, the shell hook disables itself so
            VS Code Terminal Suggest and Otty keep their native completions
            without conflict.
          </li>
          <li>
            <strong className="text-[#d6dee8]">
              Lightweight Rust architecture:
            </strong>{" "}
            Three focused processes (
            <code className="font-mono text-[#cdd6e0]">easy-complete</code>,{" "}
            <code className="font-mono text-[#cdd6e0]">ecterm</code>, and{" "}
            <code className="font-mono text-[#cdd6e0]">ec</code>) communicate
            over local Unix domain sockets using Protobuf. Overlay and settings
            WebViews are created on demand and released when idle.
          </li>
        </GuideList>

        <h2 className={GUIDE_HEADING}>What it deliberately leaves out</h2>
        <p className={GUIDE_PARAGRAPH}>
          Easy Complete is not an AI coding agent, not a terminal chat sidebar,
          and not a cloud sync platform. It does not require creating an account
          or routing keystrokes through an LLM. Anonymous usage counters (app
          opens, install/update events, and daily completion counts — never
          command text or file paths) are optional and can be turned off with
          one command:
        </p>
        <pre className={GUIDE_CODE}>ec telemetry disable</pre>

        <h2 className={GUIDE_HEADING}>
          Migrating from Fig or Amazon Q Developer CLI
        </h2>
        <p className={GUIDE_PARAGRAPH}>
          Running two PTY-wrapping autocomplete tools in the same shell causes
          duplicate prompt hooks and competing popups. Before installing Easy
          Complete, remove old Fig or Amazon Q shell hooks from{" "}
          <code className="font-mono text-[#cdd6e0]">~/.zshrc</code>,{" "}
          <code className="font-mono text-[#cdd6e0]">~/.bashrc</code>, or{" "}
          <code className="font-mono text-[#cdd6e0]">
            ~/.config/fish/config.fish
          </code>{" "}
          (look for <code className="font-mono text-[#cdd6e0]">fig</code> or{" "}
          <code className="font-mono text-[#cdd6e0]">q</code> pre/post blocks),
          then install Easy Complete:
        </p>
        <pre className={GUIDE_CODE}>{`# 1. Install Easy Complete via Homebrew
brew install chen86860/tap/easy-complete

# 2. Launch the app from /Applications and approve Accessibility permission
open -a "Easy Complete"

# 3. Reload your shell and verify integrations
exec $SHELL
ec doctor`}</pre>

        <h2 className={GUIDE_HEADING}>Frequently asked questions</h2>
        <div className="my-6 divide-y divide-[#1c232d] border-y border-[#1c232d]">
          {FAQS.map((faq) => (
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
            Download Easy Complete for macOS (ARM64)
          </a>
        </p>

        <RelatedGuides
          links={[
            {
              href: "/install",
              label: "Install Easy Complete on macOS",
              description:
                "Homebrew or DMG, shell setup, Accessibility permission, and ec doctor verification.",
            },
            {
              href: "/terminals/ghostty",
              label: "Use it with Ghostty",
              description:
                "How the bundled macOS input method tracks the Ghostty cursor.",
            },
            {
              href: "/troubleshooting",
              label: "Troubleshooting",
              description:
                "Fix missing suggestions, PATH issues, or misaligned popups.",
            },
            {
              href: "/privacy-policy",
              label: "Privacy policy & telemetry",
              description:
                "Every network request Easy Complete can make and how to disable it.",
            },
          ]}
        />
      </GuidePage>
    </>
  );
}
