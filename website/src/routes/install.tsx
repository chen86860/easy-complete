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

const TITLE = "Install Easy Complete on macOS — Terminal Autocomplete";
const DESCRIPTION =
  "Step-by-step guide to installing Easy Complete on Apple Silicon macOS with Homebrew or DMG, configuring zsh/bash/fish hooks, granting Accessibility permission, verifying with ec doctor, and uninstalling cleanly.";

const ALTERNATES = [
  { locale: "en" as const, path: "/install" },
  { locale: "zh-CN" as const, path: "/zh/install" },
];

const FAQS = [
  {
    question: "Does Easy Complete support Intel Macs?",
    answer:
      "The published DMG and Homebrew cask target Apple Silicon (ARM64) Macs running macOS 13 (Ventura) or later. Intel users would need to build from source locally.",
  },
  {
    question: "What files does Easy Complete modify during setup?",
    answer:
      "First launch places the ec and ecterm binaries in ~/.local/bin, adds pre/post integration blocks to your shell rc file (~/.zshrc, ~/.bashrc, or ~/.config/fish/config.fish), and optionally registers the bundled macOS input method under ~/Library/Input Methods/EasyCompleteInputMethod.app.",
  },
  {
    question: "How do I completely uninstall Easy Complete?",
    answer:
      "Run ec uninstall and then exec $SHELL. It removes shell hooks, CLI binaries, the Easy Complete input method, login item, preferences, caches, and the app itself. On v2.9.0 and later it also removes the Homebrew cask automatically.",
  },
];

export const Route = createFileRoute("/install")({
  head: () =>
    pageHead({
      title: TITLE,
      description: DESCRIPTION,
      path: "/install",
      locale: "en",
      alternates: ALTERNATES,
    }),
  component: InstallPage,
});

function InstallPage() {
  return (
    <>
      <SeoJsonLd
        data={guideSchema({
          title: TITLE,
          description: DESCRIPTION,
          path: "/install",
          crumbLabel: "Install guide",
        })}
      />
      <SeoJsonLd data={faqSchema(FAQS)} />
      <GuidePage
        eyebrow="Install guide"
        title="Terminal autocomplete, installed in five minutes."
        intro="Easy Complete runs locally on Apple Silicon Macs with zsh, bash, and fish. Install the signed app, approve one macOS permission, reload your shell, and verify everything with ec doctor."
        hrefs={{ en: "/install", "zh-CN": "/zh/install" }}
      >
        <GuideCallout>
          <strong>Requirements:</strong> macOS 13 (Ventura) or later, an Apple
          Silicon Mac (M1 or newer), and{" "}
          <code className="font-mono">zsh</code>,{" "}
          <code className="font-mono">bash</code>, or{" "}
          <code className="font-mono">fish</code>. Both the Homebrew Cask and
          DMG are signed with Developer ID and notarized by Apple.
        </GuideCallout>

        <h2 className={GUIDE_HEADING}>1. Install with Homebrew or DMG</h2>
        <p className={GUIDE_PARAGRAPH}>
          Homebrew is the fastest way to install and keep upgrades simple. The
          Easy Complete tap is added automatically:
        </p>
        <pre className={GUIDE_CODE}>
          brew install chen86860/tap/easy-complete
        </pre>
        <p className={GUIDE_PARAGRAPH}>
          Prefer a manual download? Grab the latest signed ARM64 DMG from GitHub
          Releases, open it, and drag{" "}
          <strong className="text-[#d6dee8]">Easy Complete.app</strong> into{" "}
          <code className="font-mono text-[#cdd6e0]">/Applications</code>.
        </p>
        <p className="mb-8">
          <a
            href={DOWNLOAD_URL}
            className="inline-flex rounded-[10px] bg-(--accent) px-5 py-3 font-semibold text-[#06140a] transition hover:brightness-110"
          >
            Download the ARM64 DMG instead
          </a>
        </p>

        <h2 className={GUIDE_HEADING}>
          2. Launch Easy Complete (and what first launch installs)
        </h2>
        <p className={GUIDE_PARAGRAPH}>
          Open <strong className="text-[#d6dee8]">Easy Complete</strong> from{" "}
          <code className="font-mono text-[#cdd6e0]">/Applications</code>. The
          onboarding checklist sets up three local pieces automatically:
        </p>
        <GuideList>
          <li>
            <strong className="text-[#d6dee8]">CLI &amp; PTY binaries:</strong>{" "}
            links <code className="font-mono text-[#cdd6e0]">ec</code> and{" "}
            <code className="font-mono text-[#cdd6e0]">ecterm</code> into{" "}
            <code className="font-mono text-[#cdd6e0]">~/.local/bin</code>.
          </li>
          <li>
            <strong className="text-[#d6dee8]">Shell integration:</strong> adds
            a small pre/post block to your{" "}
            <code className="font-mono text-[#cdd6e0]">zsh</code>,{" "}
            <code className="font-mono text-[#cdd6e0]">bash</code>, or{" "}
            <code className="font-mono text-[#cdd6e0]">fish</code> config so new
            shells connect to the running app. When Easy Complete is quit, the
            hook stands down completely so VS Code and Otty keep their native
            completions.
          </li>
          <li>
            <strong className="text-[#d6dee8]">
              Bundled input method (when needed):
            </strong>{" "}
            if setup detects Ghostty, Kitty, WezTerm, Alacritty, Otty, Zed, or a
            JetBrains IDE, it offers to register{" "}
            <code className="font-mono text-[#cdd6e0]">
              EasyCompleteInputMethod.app
            </code>{" "}
            so the popup can follow the caret to the pixel.
          </li>
        </GuideList>
        <p className={GUIDE_PARAGRAPH}>
          You can also enable <strong className="text-[#d6dee8]">Launch at login</strong>{" "}
          from the menu bar icon&apos;s Settings window (managed natively via
          macOS <code className="font-mono text-[#cdd6e0]">SMAppService</code>).
        </p>

        <h2 className={GUIDE_HEADING}>3. Grant Accessibility permission</h2>
        <p className={GUIDE_PARAGRAPH}>
          macOS requires Accessibility permission so Easy Complete can detect
          the focused terminal window and place the native suggestion popup
          beside your cursor. Approve{" "}
          <strong className="text-[#d6dee8]">Easy Complete</strong> under:
        </p>
        <pre className={GUIDE_CODE}>
          System Settings → Privacy &amp; Security → Accessibility
        </pre>
        <p className={GUIDE_PARAGRAPH}>
          If the system prompt did not appear automatically, trigger it from
          your terminal:
        </p>
        <pre className={GUIDE_CODE}>ec debug prompt-accessibility</pre>

        <h2 className={GUIDE_HEADING}>
          4. Reload your shell (and restart GPU terminals)
        </h2>
        <p className={GUIDE_PARAGRAPH}>
          Shell sessions that were already open before Easy Complete launched
          were not instrumented. Open a new terminal window, or replace the
          current shell process in place:
        </p>
        <pre className={GUIDE_CODE}>{`# Works in zsh, bash, and fish
exec $SHELL`}</pre>
        <p className={GUIDE_PARAGRAPH}>
          Check that <code className="font-mono text-[#cdd6e0]">~/.local/bin</code>{" "}
          is on your <code className="font-mono text-[#cdd6e0]">PATH</code> so{" "}
          <code className="font-mono text-[#cdd6e0]">ec</code> is reachable in
          every shell:
        </p>
        <pre className={GUIDE_CODE}>{`# zsh (~/.zshrc) or bash (~/.bashrc)
export PATH="$HOME/.local/bin:$PATH"

# fish (~/.config/fish/config.fish)
fish_add_path ~/.local/bin`}</pre>
        <p className={GUIDE_PARAGRAPH}>
          If you use <strong className="text-[#d6dee8]">Ghostty</strong>,{" "}
          <strong className="text-[#d6dee8]">Kitty</strong>,{" "}
          <strong className="text-[#d6dee8]">WezTerm</strong>,{" "}
          <strong className="text-[#d6dee8]">Alacritty</strong>,{" "}
          <strong className="text-[#d6dee8]">Otty</strong>, or{" "}
          <strong className="text-[#d6dee8]">Zed</strong>, quit the terminal
          completely with <code className="font-mono text-[#cdd6e0]">⌘Q</code>{" "}
          and reopen it once — macOS only loads newly registered input methods
          when an app process starts fresh.
        </p>

        <h2 className={GUIDE_HEADING}>5. Verify with ec doctor &amp; try a command</h2>
        <p className={GUIDE_PARAGRAPH}>
          Run the built-in health check. It inspects Accessibility permission,
          shell rc hooks, the desktop daemon connection, and the input method
          separately so you know immediately if anything is missing:
        </p>
        <pre className={GUIDE_CODE}>{`ec doctor
# Then type "git " or "docker " to see the popup appear beside the cursor`}</pre>

        <div className="my-8 overflow-x-auto rounded-[14px] border border-[#1c232d]">
          <table className="w-full min-w-130 border-collapse text-left text-sm">
            <thead className="border-b border-[#1c232d] bg-[#0d1219] font-mono text-xs text-[#65707d]">
              <tr>
                <th className="px-5 py-3.5">Shortcut</th>
                <th className="px-5 py-3.5">Action</th>
              </tr>
            </thead>
            <tbody className="text-[#9aa4b0]">
              {[
                ["↑ / ↓ (or ⇧⇥, ⌃P / ⌃N)", "Move through suggestions"],
                ["↩ (Enter)", "Accept the highlighted suggestion"],
                ["⇥ (Tab)", "Insert the shared prefix, or cycle to the next item"],
                ["Esc", "Dismiss the popup"],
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

        <h2 className={GUIDE_HEADING}>Updating and uninstalling cleanly</h2>
        <p className={GUIDE_PARAGRAPH}>
          Easy Complete checks for signed updates through Sparkle (you can also
          run <code className="font-mono text-[#cdd6e0]">ec update</code> or{" "}
          <code className="font-mono text-[#cdd6e0]">
            brew upgrade --cask easy-complete
          </code>
          ). To remove Easy Complete completely — including shell hooks, CLI
          binaries, its input method, login item, preferences, Accessibility
          entry, and caches — run:
        </p>
        <pre className={GUIDE_CODE}>{`ec uninstall
exec $SHELL

# Only if brew list --cask still lists easy-complete (v2.8.0 and earlier):
brew uninstall --zap --cask chen86860/tap/easy-complete`}</pre>

        <h2 className={GUIDE_HEADING}>Build from source</h2>
        <p className={GUIDE_PARAGRAPH}>
          Developers who prefer to inspect or customize the Rust crates and
          bundled specs can build the exact same{" "}
          <code className="font-mono text-[#cdd6e0]">.app</code> locally:
        </p>
        <pre className={GUIDE_CODE}>{`git clone https://github.com/chen86860/easy-complete.git
cd easy-complete
./scripts/install.sh
exec $SHELL`}</pre>

        <h2 className={GUIDE_HEADING}>Install FAQ</h2>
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

        <RelatedGuides
          links={[
            {
              href: "/terminals/ghostty",
              label: "Ghostty setup guide",
              description: "How input-method cursor tracking works in Ghostty.",
            },
            {
              href: "/troubleshooting",
              label: "Troubleshooting",
              description: "Fix missing suggestions, permissions, or shell hooks.",
            },
            {
              href: "/fig-alternative",
              label: "Switching from Fig or Amazon Q?",
              description: "Compare options and clean up old shell hooks.",
            },
            {
              href: "/docs#terminals",
              label: "Supported terminals matrix",
              description: "See which cursor-tracking path your terminal uses.",
            },
          ]}
        />
      </GuidePage>
    </>
  );
}
