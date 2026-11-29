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

const TITLE = "Ghostty Autocomplete on macOS — Easy Complete";
const DESCRIPTION =
  "Add IDE-style inline autocomplete to Ghostty on macOS with Easy Complete. Learn how the bundled macOS input method tracks the Ghostty cursor, how to set it up, and how to fix drift.";
const ALTERNATES = [
  { locale: "en" as const, path: "/terminals/ghostty" },
  { locale: "zh-CN" as const, path: "/zh/terminals/ghostty" },
];

const FAQS = [
  {
    question: "Why does Ghostty need an input method for autocomplete?",
    answer:
      "Ghostty renders its terminal grid directly on the GPU and does not expose the live caret position through the standard macOS Accessibility path alone. Easy Complete bundles a minimal IMKit helper (EasyCompleteInputMethod.app) solely to report pixel-accurate cursor coordinates.",
  },
  {
    question: "Does the Easy Complete input method change how I type Chinese, Japanese, or English?",
    answer:
      "No. It acts as a lightweight cursor-reporting helper registered alongside your normal input sources, and you can verify or uninstall it cleanly at any time with ec doctor or ec uninstall.",
  },
  {
    question: "Why didn't Ghostty pick up the input method after I closed the window?",
    answer:
      "macOS loads newly registered input methods when an application process starts. Closing a Ghostty window keeps the process alive — press ⌘Q to quit Ghostty completely and reopen it.",
  },
];

export const Route = createFileRoute("/terminals/ghostty")({
  head: () =>
    pageHead({
      title: TITLE,
      description: DESCRIPTION,
      path: "/terminals/ghostty",
      alternates: ALTERNATES,
    }),
  component: GhosttyPage,
});

function GhosttyPage() {
  return (
    <>
      <SeoJsonLd
        data={guideSchema({
          title: TITLE,
          description: DESCRIPTION,
          path: "/terminals/ghostty",
          crumbLabel: "Ghostty autocomplete",
        })}
      />
      <SeoJsonLd data={faqSchema(FAQS)} />
      <GuidePage
        eyebrow="Ghostty autocomplete"
        title="IDE-style completions that follow your Ghostty cursor."
        intro="Ghostty is fast and GPU-rendered, which means standard Accessibility calls cannot locate its text caret on their own. Easy Complete pairs local shell hooks with a bundled macOS input method so suggestions float right beside your Ghostty cursor."
        hrefs={{ en: "/terminals/ghostty", "zh-CN": "/zh/terminals/ghostty" }}
      >
        <GuideCallout>
          <strong>Key rule for Ghostty:</strong> after registering the bundled
          input method, quit Ghostty completely with{" "}
          <code className="font-mono">⌘Q</code> and reopen it. Simply closing
          tabs or windows does not reload macOS input methods.
        </GuideCallout>

        <div className="mb-10 divide-y divide-[#1c232d] overflow-hidden rounded-[14px] border border-[#1c232d] bg-[#0d1219]">
          {[
            [
              "Cursor tracking",
              "Bundled macOS input method (EasyCompleteInputMethod.app)",
            ],
            ["Bundle ID", "com.mitchellh.ghostty"],
            ["Supported shells", "zsh, bash, fish (plus tmux and Zellij panes)"],
            ["Requirements", "macOS 13+ on Apple Silicon (ARM64)"],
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

        <h2 className={GUIDE_HEADING}>How Ghostty integration works</h2>
        <p className={GUIDE_PARAGRAPH}>
          Easy Complete splits autocomplete inside Ghostty into two clean local
          channels that talk to the desktop app over Unix sockets:
        </p>
        <GuideList>
          <li>
            <strong className="text-[#d6dee8]">Shell edit buffer:</strong>{" "}
            <code className="font-mono text-[#cdd6e0]">ecterm</code> sits
            between Ghostty and your shell (
            <code className="font-mono text-[#cdd6e0]">zsh</code>,{" "}
            <code className="font-mono text-[#cdd6e0]">bash</code>, or{" "}
            <code className="font-mono text-[#cdd6e0]">fish</code>) to read the
            current working directory, command line text, and cursor offset —
            with no changes required to your Ghostty config file.
          </li>
          <li>
            <strong className="text-[#d6dee8]">Caret coordinates:</strong> the
            bundled IMKit helper (
            <code className="font-mono text-[#cdd6e0]">
              ~/Library/Input Methods/EasyCompleteInputMethod.app
            </code>
            ) reports the exact screen position of Ghostty&apos;s active cursor
            so the native overlay aligns across splits, tabs, and external
            displays.
          </li>
        </GuideList>

        <h2 className={GUIDE_HEADING}>Set up Ghostty autocomplete</h2>
        <GuideList>
          <li>
            <a
              href="/install"
              className="text-(--accent) underline underline-offset-4"
            >
              Install Easy Complete
            </a>{" "}
            via Homebrew or the DMG, launch it, and approve Accessibility under{" "}
            <code className="font-mono text-[#cdd6e0]">
              System Settings → Privacy &amp; Security → Accessibility
            </code>
            .
          </li>
          <li>
            Allow first-run setup to register the bundled input method (or run{" "}
            <code className="font-mono text-[#cdd6e0]">
              ec integrations install input-method
            </code>{" "}
            manually).
          </li>
          <li>
            Press <code className="font-mono text-[#cdd6e0]">⌘Q</code> to quit
            Ghostty completely, reopen Ghostty, and verify both halves with{" "}
            <code className="font-mono text-[#cdd6e0]">ec doctor</code>.
          </li>
        </GuideList>
        <pre className={GUIDE_CODE}>{`ec integrations install input-method
# Quit Ghostty with ⌘Q and reopen it, then run:
ec doctor`}</pre>

        <h2 className={GUIDE_HEADING}>Splits, tabs, tmux, and Zellij</h2>
        <p className={GUIDE_PARAGRAPH}>
          Every Ghostty split and tab runs its own shell session, so suggestions
          automatically reflect the working directory and git repository of the
          focused pane. If you run{" "}
          <code className="font-mono text-[#cdd6e0]">tmux</code> or{" "}
          <code className="font-mono text-[#cdd6e0]">Zellij</code> inside
          Ghostty, make sure Easy Complete is running before creating the
          session — or open a fresh pane with{" "}
          <code className="font-mono text-[#cdd6e0]">exec $SHELL</code>.
        </p>

        <h2 className={GUIDE_HEADING}>
          Fixing misaligned or missing popups in Ghostty
        </h2>
        <p className={GUIDE_PARAGRAPH}>
          If the popup drifts after a Ghostty or macOS update, re-register the
          input method, confirm Accessibility is still checked, and restart
          Ghostty with <code className="font-mono text-[#cdd6e0]">⌘Q</code>:
        </p>
        <pre className={GUIDE_CODE}>{`ec integrations install input-method
ec debug prompt-accessibility`}</pre>

        <h2 className={GUIDE_HEADING}>Keyboard controls</h2>
        <GuideList>
          <li>
            <code className="font-mono text-[#cdd6e0]">
              ↑ / ↓ (or ⇧⇥, ⌃P / ⌃N)
            </code>{" "}
            moves through suggestions.
          </li>
          <li>
            <code className="font-mono text-[#cdd6e0]">↩ (Enter)</code> accepts
            the highlighted suggestion.
          </li>
          <li>
            <code className="font-mono text-[#cdd6e0]">⇥ (Tab)</code> inserts
            the shared prefix or moves to the next suggestion.
          </li>
          <li>
            <code className="font-mono text-[#cdd6e0]">Esc</code> dismisses the
            popup.
          </li>
        </GuideList>

        <h2 className={GUIDE_HEADING}>Ghostty FAQ</h2>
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
              href: "/install",
              label: "Install on macOS",
              description: "Homebrew or DMG, permissions, shell reload, and ec doctor.",
            },
            {
              href: "/troubleshooting",
              label: "Troubleshooting",
              description: "Fix permissions, PATH, tmux, and input-method issues.",
            },
            {
              href: "/docs#terminals",
              label: "All supported terminals",
              description: "Full compatibility matrix for Kitty, WezTerm, Alacritty, Zed, Otty, and iTerm2.",
            },
            {
              href: "/fig-alternative",
              label: "Looking for a Fig alternative?",
              description: "Compare Easy Complete with Amazon Q CLI, Warp, and Inshellisense.",
            },
          ]}
        />
      </GuidePage>
    </>
  );
}
