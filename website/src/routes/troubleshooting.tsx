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

const TITLE = "Fix macOS Terminal Autocomplete — Easy Complete Troubleshooting";
const DESCRIPTION =
  "Troubleshoot missing, misaligned, or disabled Easy Complete suggestions on macOS: Accessibility permission, shell hooks, Ghostty/Kitty/WezTerm/Alacritty/Zed input method, tmux, PATH, and ec doctor.";
const ALTERNATES = [
  { locale: "en" as const, path: "/troubleshooting" },
  { locale: "zh-CN" as const, path: "/zh/troubleshooting" },
];

const FAQS = [
  {
    question: "Why do suggestions work in new terminal windows but not existing ones?",
    answer:
      "Easy Complete decides whether to instrument a shell once when that shell starts. If a terminal tab or tmux session opened before Easy Complete was running, start a new tab or run exec $SHELL inside the existing pane.",
  },
  {
    question: "Why is the popup misaligned or stuck in Ghostty, Kitty, WezTerm, Alacritty, Zed, or Otty?",
    answer:
      "Those terminals rely on the bundled macOS input method for pixel-accurate caret tracking. Re-register it with ec integrations install input-method, then completely quit the terminal with ⌘Q (closing windows is not enough) and reopen it.",
  },
  {
    question: "Why did completions stop working after an app update?",
    answer:
      "macOS occasionally invalidates the Accessibility entry after an app bundle is replaced. Remove and re-add Easy Complete under System Settings → Privacy & Security → Accessibility, or run ec debug prompt-accessibility and restart the app.",
  },
  {
    question: "How do I disable autocomplete for a specific CLI command?",
    answer:
      "Use ec settings autocomplete.disableForCommands to exclude specific commands, or toggle autocomplete.helpFallback if you want to turn off local --help spec generation for tools without a bundled spec.",
  },
];

export const Route = createFileRoute("/troubleshooting")({
  head: () =>
    pageHead({
      title: TITLE,
      description: DESCRIPTION,
      path: "/troubleshooting",
      alternates: ALTERNATES,
    }),
  component: TroubleshootingPage,
});

function TroubleshootingPage() {
  return (
    <>
      <SeoJsonLd
        data={guideSchema({
          title: TITLE,
          description: DESCRIPTION,
          path: "/troubleshooting",
          crumbLabel: "Troubleshooting",
        })}
      />
      <SeoJsonLd data={faqSchema(FAQS)} />
      <GuidePage
        eyebrow="Troubleshooting"
        title="When suggestions disappear, start with ec doctor."
        intro="Almost every macOS terminal autocomplete issue traces back to one of four causes: Accessibility permission state, a shell opened before the app launched, a terminal input method that needs re-registration, or ~/.local/bin missing from PATH."
        hrefs={{ en: "/troubleshooting", "zh-CN": "/zh/troubleshooting" }}
      >
        <GuideCallout>
          Start with <code className="font-mono">ec doctor</code>. It checks
          Accessibility permission, shell rc hooks, the desktop daemon, and the
          bundled input method separately before you edit any config by hand.
        </GuideCallout>
        <pre className={GUIDE_CODE}>{`ec doctor        # run interactive health checks
ec diagnostic    # print full environment & integration snapshot
ec issue         # open a pre-filled GitHub issue report`}</pre>

        <h2 className={GUIDE_HEADING}>1. No suggestions appear at all</h2>
        <p className={GUIDE_PARAGRAPH}>
          Walk through this checklist in order — most setups recover by step 3:
        </p>
        <GuideList>
          <li>
            <strong className="text-[#d6dee8]">
              Confirm Easy Complete is running:
            </strong>{" "}
            look for the Easy Complete icon in the macOS menu bar. When the
            desktop app is closed, shell integration intentionally stands down
            so VS Code Terminal Suggest and Otty keep their native completions.
          </li>
          <li>
            <strong className="text-[#d6dee8]">
              Verify Accessibility permission:
            </strong>{" "}
            open{" "}
            <code className="font-mono text-[#cdd6e0]">
              System Settings → Privacy &amp; Security → Accessibility
            </code>{" "}
            and confirm Easy Complete is checked. If you recently upgraded the
            app, toggle it off and back on (or remove and re-add it).
          </li>
          <li>
            <strong className="text-[#d6dee8]">
              Start a fresh shell session:
            </strong>{" "}
            any terminal window opened before Easy Complete launched stays
            uninstrumented for its entire lifetime. Run{" "}
            <code className="font-mono text-[#cdd6e0]">exec $SHELL</code> or
            open a new window and test with{" "}
            <code className="font-mono text-[#cdd6e0]">git </code> or{" "}
            <code className="font-mono text-[#cdd6e0]">npm </code>.
          </li>
        </GuideList>
        <pre className={GUIDE_CODE}>{`ec debug prompt-accessibility
exec $SHELL
ec doctor`}</pre>

        <h2 className={GUIDE_HEADING}>
          2. Popup is missing or misaligned in Ghostty, Kitty, WezTerm,
          Alacritty, Zed, or Otty
        </h2>
        <p className={GUIDE_PARAGRAPH}>
          GPU-rendered and custom terminals do not expose the text caret through
          the standard Accessibility path alone. Easy Complete ships a dedicated
          macOS input method (
          <code className="font-mono text-[#cdd6e0]">
            EasyCompleteInputMethod.app
          </code>
          ) whose only job is reporting pixel-accurate cursor coordinates.
        </p>
        <p className={GUIDE_PARAGRAPH}>
          If suggestions appear in the wrong corner or stop following the cursor
          after a terminal update, re-register the input method and{" "}
          <strong className="text-[#d6dee8]">
            completely quit the terminal with ⌘Q
          </strong>{" "}
          (closing windows is not enough for single-process apps like Kitty or
          WezTerm):
        </p>
        <pre className={GUIDE_CODE}>{`ec integrations install input-method
# Then quit your terminal with ⌘Q and reopen it`}</pre>
        <p className={GUIDE_PARAGRAPH}>
          Note for <strong className="text-[#d6dee8]">iTerm2</strong> and{" "}
          <strong className="text-[#d6dee8]">Apple Terminal</strong>: neither
          uses the input method. If suggestions drift there, re-approve
          Accessibility permission rather than running the input-method command.
        </p>

        <h2 className={GUIDE_HEADING}>
          3. Completions do not show up inside tmux or Zellij
        </h2>
        <p className={GUIDE_PARAGRAPH}>
          Easy Complete instruments the shell running inside each multiplexer
          pane. If you reattach to a{" "}
          <code className="font-mono text-[#cdd6e0]">tmux</code> or{" "}
          <code className="font-mono text-[#cdd6e0]">Zellij</code> session that
          was created while Easy Complete was not running, those existing pane
          shells were never wrapped by{" "}
          <code className="font-mono text-[#cdd6e0]">ecterm</code>.
        </p>
        <p className={GUIDE_PARAGRAPH}>
          Make sure Easy Complete is running in the menu bar, then open a new
          window or reload the shell inside the pane:
        </p>
        <pre className={GUIDE_CODE}>{`tmux new-window
# or inside the current pane:
exec $SHELL`}</pre>
        <p className={GUIDE_PARAGRAPH}>
          In <strong className="text-[#d6dee8]">WezTerm</strong> SSH domains,
          completions are generated by the shell running on the remote host, so
          remote panes only suggest full command trees if shell integration is
          installed on that remote machine.
        </p>

        <h2 className={GUIDE_HEADING}>4. The ec command is not found</h2>
        <p className={GUIDE_PARAGRAPH}>
          First launch places the{" "}
          <code className="font-mono text-[#cdd6e0]">ec</code> and{" "}
          <code className="font-mono text-[#cdd6e0]">ecterm</code> binaries in{" "}
          <code className="font-mono text-[#cdd6e0]">~/.local/bin</code>. Verify
          that directory exists in your{" "}
          <code className="font-mono text-[#cdd6e0]">PATH</code> and reload your
          shell:
        </p>
        <pre className={GUIDE_CODE}>{`echo "$PATH"
command -v ec

# Add to ~/.zshrc or ~/.bashrc if missing:
export PATH="$HOME/.local/bin:$PATH"

# Or in fish:
fish_add_path ~/.local/bin`}</pre>

        <h2 className={GUIDE_HEADING}>
          5. Coexisting with Otty, iTerm2, and VS Code shell integrations
        </h2>
        <GuideList>
          <li>
            <strong className="text-[#d6dee8]">Otty:</strong> Easy Complete
            leaves Otty&apos;s trailer block at the end of{" "}
            <code className="font-mono text-[#cdd6e0]">~/.bashrc</code> or{" "}
            <code className="font-mono text-[#cdd6e0]">~/.zshrc</code> intact.
            Always launch Easy Complete before opening Otty so new tabs pick up
            completions.
          </li>
          <li>
            <strong className="text-[#d6dee8]">iTerm2:</strong> Easy
            Complete&apos;s prompt hooks are additive and coexist with iTerm2
            Shell Integration and{" "}
            <code className="font-mono text-[#cdd6e0]">tmux -CC</code> mode.
          </li>
          <li>
            <strong className="text-[#d6dee8]">VS Code / Cursor / Zed:</strong>{" "}
            Easy Complete only instruments the integrated terminal panel and
            never touches editor completions. When Easy Complete is quit, VS
            Code&apos;s built-in Terminal Suggest remains untouched.
          </li>
        </GuideList>

        <h2 className={GUIDE_HEADING}>
          6. Missing specs or turning off completions for one CLI
        </h2>
        <p className={GUIDE_PARAGRAPH}>
          Easy Complete bundles hundreds of specs locally and falls back to
          parsing <code className="font-mono text-[#cdd6e0]">--help</code>{" "}
          output for third-party executables outside macOS system folders. You
          can inspect or customize settings directly from the CLI:
        </p>
        <pre className={GUIDE_CODE}>{`ec settings list
ec settings autocomplete.helpFallback false
ec settings autocomplete.disableForCommands '["my-cli"]'`}</pre>

        <h2 className={GUIDE_HEADING}>7. Collect diagnostics before filing an issue</h2>
        <p className={GUIDE_PARAGRAPH}>
          If <code className="font-mono text-[#cdd6e0]">ec doctor</code> does
          not pinpoint the issue, capture the integration and environment
          snapshot, review the output to remove anything private, and attach it
          to a GitHub issue:
        </p>
        <pre className={GUIDE_CODE}>{`ec diagnostic
ec issue`}</pre>

        <h2 className={GUIDE_HEADING}>Troubleshooting FAQ</h2>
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
              label: "Recheck installation",
              description: "Walk through every first-run and PATH step.",
            },
            {
              href: "/terminals/ghostty",
              label: "Ghostty guide",
              description: "Deep dive into the bundled input-method path.",
            },
            {
              href: "/docs#terminals",
              label: "All supported terminals",
              description: "Check which tracking method your terminal uses.",
            },
            {
              href: "/fig-alternative",
              label: "Migrating from Fig or Amazon Q?",
              description: "Remove old shell hooks so popups do not collide.",
            },
          ]}
        />
      </GuidePage>
    </>
  );
}
