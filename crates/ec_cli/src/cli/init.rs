use std::borrow::Cow;
use std::fmt::Display;
use std::io::{Write, stdout};
use std::path::Path;
use std::process::ExitCode;
use std::sync::LazyLock;

use clap::Args;
use crossterm::style::Stylize;
use eyre::Result;
use fig_integrations::shell::{ShellExt, When, post_script_variable};
use fig_os_shim::{Context, Env};
use fig_util::env_var::Q_SHELL;
use fig_util::{CLI_BINARY_NAME, PRODUCT_NAME, Shell, Terminal, get_parent_process_exe};
use indoc::formatdoc;

use super::internal::should_figterm_launch::should_figterm_launch_exit_status;
use crate::util::app_path_from_bundle_id;
use crate::util::desktop::suppress_without_desktop_app;

const SHELL_INTEGRATIONS_ENABLED_STATE_KEY: &str = "shell-integrations.enabled";

static IS_SNAPSHOT_TEST: LazyLock<bool> = LazyLock::new(|| fig_os_shim::Env::new().q_init_snapshot_test());

#[derive(Debug, Args, PartialEq, Eq)]
pub struct InitArgs {
    /// The shell to generate the dotfiles for
    #[arg(value_enum)]
    shell: Shell,
    /// When to generate the dotfiles for
    #[arg(value_enum)]
    when: When,
    #[arg(long)]
    rcfile: Option<String>,
}

impl InitArgs {
    pub async fn execute(&self) -> Result<ExitCode> {
        let InitArgs { shell, when, rcfile } = self;
        match shell_init(shell, when, rcfile).await {
            Ok(source) => writeln!(stdout(), "{source}"),
            Err(err) => writeln!(stdout(), "# Could not load source: {err}"),
        }
        .ok();
        Ok(ExitCode::SUCCESS)
    }
}

#[derive(PartialEq, Eq)]
enum GuardAssignment {
    BeforeSourcing,
    AfterSourcing,
}

fn escape_double_quoted(shell: &Shell, value: &str) -> String {
    match shell {
        Shell::Bash | Shell::Zsh => value
            .replace('\\', r"\\")
            .replace('"', r#"\""#)
            .replace('$', r"\$")
            .replace('`', r"\`"),
        Shell::Fish => value.replace('\\', r"\\").replace('"', r#"\""#).replace('$', r"\$"),
        Shell::Nu => value.replace('\\', r"\\").replace('"', r#"\""#),
    }
}

fn assign_shell_variable(shell: &Shell, name: impl Display, value: impl Display, exported: bool) -> String {
    let escaped = escape_double_quoted(shell, &value.to_string());
    match (shell, exported) {
        (Shell::Bash | Shell::Zsh, false) => format!("{name}=\"{escaped}\""),
        (Shell::Bash | Shell::Zsh, true) => format!("export {name}=\"{escaped}\""),
        (Shell::Fish, false) => format!("set -g {name} \"{escaped}\""),
        (Shell::Fish, true) => format!("set -gx {name} \"{escaped}\""),
        (Shell::Nu, _) => format!("let-env {name} = \"{escaped}\";"),
    }
}

fn guard_source(
    shell: &Shell,
    export: bool,
    guard_var: impl Display,
    assignment: GuardAssignment,
    source: impl Into<Cow<'static, str>>,
) -> String {
    let mut output: Vec<Cow<'static, str>> = Vec::with_capacity(4);
    output.push(match shell {
        Shell::Bash | Shell::Zsh => format!("if [ -z \"${{{guard_var}}}\" ]; then").into(),
        Shell::Fish => format!("if test -z \"${guard_var}\"").into(),
        Shell::Nu => format!("if env | any name == '{guard_var}' {{").into(),
    });

    let shell_var = assign_shell_variable(shell, guard_var, "1", export);
    match assignment {
        GuardAssignment::BeforeSourcing => {
            // If script may trigger rc file to be rerun, guard assignment must happen first to avoid recursion
            output.push(format!("  {shell_var}").into());
            for line in source.into().lines() {
                output.push(format!("  {line}").into());
            }
        },
        GuardAssignment::AfterSourcing => {
            for line in source.into().lines() {
                output.push(format!("  {line}").into());
            }
            output.push(format!("  {shell_var}").into());
        },
    }

    output.push(
        match shell {
            Shell::Bash | Shell::Zsh => "fi\n",
            Shell::Fish => "end\n",
            Shell::Nu => "}",
        }
        .into(),
    );

    output.join("\n")
}

fn single_quote(text: &str) -> String {
    format!("'{}'", text.replace('\'', r#"'\''"#))
}

async fn shell_init(shell: &Shell, when: &When, rcfile: &Option<String>) -> Result<String> {
    let mut source = init_source(shell, when, rcfile, PostPrompt::Record)?.unwrap_or_default();

    // Each CLI launch costs 10-30 ms of shell startup, and every rc file runs a pre and a post.
    // Hand the post script over now so the post shim needs no second launch. When post owes the
    // input method prompt it is left unset: only a post run may count that prompt, and this pre
    // may belong to an outer shell that execs into the PTY and never reaches post.
    if when == &When::Pre
        && matches!(shell, Shell::Bash | Shell::Zsh)
        && let Some(post) = init_source(shell, &When::Post, rcfile, PostPrompt::Defer)?
    {
        source.push_str(&format!(
            "\n# shellcheck disable=SC2016,SC2034\n{}={}\n",
            post_script_variable(rcfile.as_deref()),
            single_quote(&post)
        ));
    }

    Ok(source)
}

#[derive(PartialEq, Eq)]
enum PostPrompt {
    /// Show the input method prompt when it is due and count it.
    Record,
    /// Return `None` instead when the prompt is due, without counting it.
    Defer,
}

fn init_source(shell: &Shell, when: &When, rcfile: &Option<String>, prompt: PostPrompt) -> Result<Option<String>> {
    // Do not print any shell integrations for `.profile` as it can cause issues on launch
    if std::env::consts::OS == "linux" && matches!(rcfile.as_deref(), Some("profile")) {
        return Ok(Some("".into()));
    }

    if !fig_settings::state::get_bool_or(SHELL_INTEGRATIONS_ENABLED_STATE_KEY, true) {
        return Ok(Some(shell_integrations_disabled_code(*shell)));
    }

    // When the desktop app is not running, skip pre/post hooks entirely so other
    // terminal integrations (VS Code Terminal Suggest, Otty, etc.) keep working.
    if !*IS_SNAPSHOT_TEST && suppress_without_desktop_app(&Env::new()) {
        return Ok(Some(format!(
            "# {PRODUCT_NAME} desktop app is not running; skipping shell integration\n"
        )));
    }

    let mut to_source = Vec::new();

    if let Some(parent_process) = get_parent_process_exe() {
        to_source.push(assign_shell_variable(
            shell,
            Q_SHELL,
            if *IS_SNAPSHOT_TEST {
                Path::new("/bin/zsh").display()
            } else {
                parent_process.display()
            },
            false,
        ));
    };

    if when == &When::Pre {
        let status = if *IS_SNAPSHOT_TEST {
            0
        } else {
            should_figterm_launch_exit_status(&Context::new(), true)
        };
        to_source.push(assign_shell_variable(shell, "SHOULD_QTERM_LAUNCH", status, false));
    }

    let is_jetbrains_terminal = Terminal::is_jetbrains_terminal();

    if when == &When::Pre && shell == &Shell::Bash && is_jetbrains_terminal {
        // JediTerm does not launch as a 'true' login shell, so our normal "shopt -q login_shell" check does
        // not work. Thus, Q_IS_LOGIN_SHELL will be incorrect. We must manually set it so the
        // user's bash_profile is sourced. https://github.com/JetBrains/intellij-community/blob/master/plugins/terminal/resources/jediterm-bash.in
        to_source.push("Q_IS_LOGIN_SHELL=1".into());
    }

    if let Some(path) = fig_settings::settings::get_string_opt("qterm.path") {
        to_source.push(assign_shell_variable(shell, "Q_TERM_PATH", path, false));
    }

    let shell_integration_source = shell.get_fig_integration_source(when);
    to_source.push(shell_integration_source);

    if when == &When::Pre && is_jetbrains_terminal {
        // Manually call JetBrains shell integration after exec-ing to figterm.
        // This may recursively call out to bashrc/zshrc so make sure to assign guard variable first.

        let get_jetbrains_source = if let Some(bundle_id) = std::env::var_os("__CFBundleIdentifier") {
            if let Some(bundle) = app_path_from_bundle_id(bundle_id) {
                // The source for JetBrains shell integrations can be found here.
                // https://github.com/JetBrains/intellij-community/tree/master/plugins/terminal/resources

                // We source both the old and new location of these integrations.
                // In theory, they shouldn't both exist since they come with the app bundle itself.
                // As of writing, the bash path change isn't live, but we source it anyway.
                let bundle = bundle.replace('\'', r#"'\''"#);
                match shell {
                    Shell::Bash => Some(formatdoc! {"
                        [ -f '{bundle}/Contents/plugins/terminal/jediterm-bash.in' ] && source '{bundle}/Contents/plugins/terminal/jediterm-bash.in'
                        [ -f '{bundle}/Contents/plugins/terminal/bash/jediterm-bash.in' ] && source '{bundle}/Contents/plugins/terminal/bash/jediterm-bash.in'
                    "}),
                    Shell::Zsh => Some(formatdoc! {"
                        [ -f '{bundle}/Contents/plugins/terminal/.zshenv' ] && source '{bundle}/Contents/plugins/terminal/.zshenv'
                        [ -f '{bundle}/Contents/plugins/terminal/zsh/.zshenv' ] && source '{bundle}/Contents/plugins/terminal/zsh/.zshenv'
                    "}),
                    Shell::Fish => Some(formatdoc! {"
                        [ -f '{bundle}/Contents/plugins/terminal/fish/config.fish' ] && source '{bundle}/Contents/plugins/terminal/fish/config.fish'
                        [ -f '{bundle}/Contents/plugins/terminal/fish/init.fish' ] && source '{bundle}/Contents/plugins/terminal/fish/init.fish'
                    "}),
                    Shell::Nu => None,
                }
            } else {
                None
            }
        } else {
            None
        };

        if let Some(source) = get_jetbrains_source {
            to_source.push(guard_source(
                shell,
                false,
                "Q_JETBRAINS_SHELL_INTEGRATION",
                GuardAssignment::BeforeSourcing,
                source,
            ));
        }
    }

    #[cfg(target_os = "macos")]
    if when == &When::Post
        && !fig_integrations::input_method::InputMethod::default()
            .is_enabled()
            .unwrap_or(false)
        && let Some(terminal) = Terminal::parent_terminal(&Context::new())
    {
        let prompt_state_key = format!("prompt.input-method.{}.count", terminal.internal_id());
        let prompt_count = fig_settings::state::get_int_or(&prompt_state_key, 0);
        if terminal.supports_macos_input_method() && prompt_count < 2 {
            if prompt == PostPrompt::Defer {
                return Ok(None);
            }
            let _ = fig_settings::state::set_value(&prompt_state_key, prompt_count + 1);
            to_source.push(input_method_prompt_code(*shell, &terminal));
        }
    }

    Ok(Some(to_source.join("\n")))
}

fn shell_integrations_disabled_code(shell: Shell) -> String {
    guard_source(
        &shell,
        false,
        "Q_SHELL_INTEGRATION_DISABLED",
        GuardAssignment::AfterSourcing,
        format!(
            "printf '{PRODUCT_NAME} shell integration is disabled.\\nRe-enable by running: {}\\n'",
            format!("{CLI_BINARY_NAME} _ local-state -d {SHELL_INTEGRATIONS_ENABLED_STATE_KEY}").magenta()
        ),
    )
}

#[allow(dead_code)]
fn input_method_prompt_code(shell: Shell, terminal: &Terminal) -> String {
    guard_source(
        &shell,
        false,
        "Q_INPUT_METHOD_PROMPT",
        GuardAssignment::AfterSourcing,
        format!(
            "printf '\\n🚀 {PRODUCT_NAME} supports {terminal}!\\n\\nEnable integrations with {terminal} by \
             running:\\n  {}\\n\\n'\n",
            format!("{CLI_BINARY_NAME} integrations install input-method").magenta()
        ),
    )
}

#[allow(dead_code)]
#[cfg(test)]
mod tests {
    use std::process::{Command, Stdio};

    use super::*;

    fn run_shell_stdout(shell: &Shell, text: &str) -> String {
        let mut child = Command::new(shell.as_str())
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .spawn()
            .unwrap();

        let stdin = child.stdin.as_mut().unwrap();
        // Since these are all guarded we run the code twice to double check
        stdin.write_all(text.as_bytes()).unwrap();
        stdin.write_all(text.as_bytes()).unwrap();
        stdin.flush().unwrap();

        let output = child.wait_with_output().unwrap();
        String::from_utf8(output.stdout).unwrap()
    }

    #[test]
    fn test_prompts() {
        for shell in Shell::all_test() {
            let shell_integrations_disabled_output = run_shell_stdout(&shell, &shell_integrations_disabled_code(shell));

            println!("=== shell_integrations_disabled_code {shell:?} ===");
            println!("{shell_integrations_disabled_output}");
            println!("===");

            assert_eq!(
                shell_integrations_disabled_output,
                format!(
                    "{PRODUCT_NAME} shell integration is disabled.\nRe-enable by running: {}\n",
                    format!("{CLI_BINARY_NAME} _ local-state -d {SHELL_INTEGRATIONS_ENABLED_STATE_KEY}").magenta()
                )
            );

            let terminal = Terminal::Iterm;
            let input_method_prompt_output = run_shell_stdout(&shell, &input_method_prompt_code(shell, &terminal));

            println!("=== input_method_prompt {shell:?} ===");
            println!("{input_method_prompt_output}");
            println!("===");

            assert_eq!(
                input_method_prompt_output,
                format!(
                    "\n🚀 {PRODUCT_NAME} supports {terminal}!\n\nEnable integrations with {terminal} by running:\n  {}\n\n",
                    format!("{CLI_BINARY_NAME} integrations install input-method").magenta()
                )
            );
        }
    }
}
