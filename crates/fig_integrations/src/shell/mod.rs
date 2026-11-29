use std::io::{ErrorKind, Write};
use std::path::Path;
use std::path::PathBuf;

use async_trait::async_trait;
use cfg_if::cfg_if;
use clap::ValueEnum;
use fig_os_shim::Env;
use fig_util::{CLI_BINARY_NAME, PRODUCT_NAME, PTY_BINARY_NAME, Shell, directories};
use regex::Regex;
use serde::{Deserialize, Serialize};

use crate::error::{ErrorExt, Result};
use crate::{Error, FileIntegration, Integration, backup_file};

#[derive(Debug, Copy, Clone, PartialEq, Eq, ValueEnum, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum When {
    Pre,
    Post,
}

impl When {
    pub fn all() -> [When; 2] {
        [Self::Pre, Self::Post]
    }
}

impl std::fmt::Display for When {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            When::Pre => write!(f, "pre"),
            When::Post => write!(f, "post"),
        }
    }
}

fn integration_file_name(dotfile_name: &str, when: &When, shell: &Shell) -> String {
    format!(
        "{}.{when}.{shell}",
        Regex::new(r"^\.").unwrap().replace_all(dotfile_name, ""),
    )
}

pub trait ShellExt {
    fn get_shell_integrations(&self, env: &Env) -> Result<Vec<Box<dyn ShellIntegration>>>;
    /// Script integrations are installed into ~/.fig/shell
    fn get_script_integrations(&self) -> Result<Vec<ShellScriptShellIntegration>>;
    fn get_fig_integration_source(&self, when: &When) -> String;
}

impl ShellExt for Shell {
    fn get_script_integrations(&self) -> Result<Vec<ShellScriptShellIntegration>> {
        let mut integrations = vec![];

        for file in match self {
            Shell::Bash => [".bashrc", ".bash_profile", ".bash_login", ".profile"].iter(),
            Shell::Zsh => [".zshrc", ".zprofile"].iter(),
            Shell::Fish | Shell::Nu => [].iter(),
        } {
            for when in &When::all() {
                let path = directories::fig_data_dir()?
                    .join("shell")
                    .join(integration_file_name(file, when, self));

                integrations.push(ShellScriptShellIntegration {
                    shell: *self,
                    when: *when,
                    path,
                });
            }
        }

        Ok(integrations)
    }

    fn get_shell_integrations(&self, env: &Env) -> Result<Vec<Box<dyn ShellIntegration>>> {
        let config_dir = self.get_config_directory(env)?;

        let integrations: Vec<Box<dyn ShellIntegration>> = match self {
            Shell::Bash => {
                let mut configs = vec![".bashrc"];
                let other_configs = [".profile", ".bash_login", ".bash_profile"];

                configs.extend(other_configs.into_iter().filter(|f| config_dir.join(f).exists()));

                // Include .profile if none of [.profile, .bash_login, .bash_profile] exist.
                if configs.len() == 1 {
                    configs.push(other_configs[0]);
                }

                configs
                    .into_iter()
                    .map(|filename| {
                        Box::new(DotfileShellIntegration {
                            pre: true,
                            post: true,
                            shell: *self,
                            dotfile_directory: config_dir.clone(),
                            dotfile_name: filename,
                        }) as Box<dyn ShellIntegration>
                    })
                    .collect()
            },
            Shell::Zsh => vec![".zshrc", ".zprofile"]
                .into_iter()
                .map(|filename| {
                    Box::new(DotfileShellIntegration {
                        pre: true,
                        post: true,
                        shell: *self,
                        dotfile_directory: config_dir.clone(),
                        dotfile_name: filename,
                    }) as Box<dyn ShellIntegration>
                })
                .collect(),
            Shell::Fish => {
                let fish_config_dir = config_dir.join("conf.d");
                vec![
                    Box::new(ShellScriptShellIntegration {
                        when: When::Pre,
                        shell: *self,
                        path: fish_config_dir.join("00_fig_pre.fish"),
                    }),
                    Box::new(ShellScriptShellIntegration {
                        when: When::Post,
                        shell: *self,
                        path: fish_config_dir.join("99_fig_post.fish"),
                    }),
                ]
            },
            Shell::Nu => vec![],
        };

        Ok(integrations)
    }

    fn get_fig_integration_source(&self, when: &When) -> String {
        let script = match (self, when) {
            (Shell::Fish, When::Pre) => include_str!("scripts/pre.fish"),
            (Shell::Fish, When::Post) => include_str!("scripts/post.fish"),
            (Shell::Zsh, When::Pre) => include_str!("scripts/pre.sh"),
            (Shell::Zsh, When::Post) => include_str!("scripts/post.zsh"),
            (Shell::Bash, When::Pre) => {
                concat!(
                    "function __fig_source_bash_preexec() {\n",
                    include_str!("scripts/bash-preexec.sh"),
                    "}\n",
                    "__fig_source_bash_preexec\n",
                    "# shellcheck disable=SC2329\n",
                    "function __bp_adjust_histcontrol() { :; }\n",
                    include_str!("scripts/pre.sh")
                )
            },
            (Shell::Bash, When::Post) => {
                concat!(
                    "function __fig_source_bash_preexec() {\n",
                    include_str!("scripts/bash-preexec.sh"),
                    "}\n",
                    "__fig_source_bash_preexec\n",
                    "# shellcheck disable=SC2329\n",
                    "function __bp_adjust_histcontrol() { :; }\n",
                    include_str!("scripts/post.bash")
                )
            },
            (Shell::Nu, When::Pre) => include_str!("scripts/pre.nu"),
            (Shell::Nu, When::Post) => include_str!("scripts/post.nu"),
        };

        script
            .replace("{{CLI_BINARY_NAME}}", CLI_BINARY_NAME)
            .replace("{{PTY_BINARY_NAME}}", PTY_BINARY_NAME)
    }
}

pub trait ShellIntegration: Send + Sync + Integration + ShellIntegrationClone {
    // The unique name of the integration file
    fn file_name(&self) -> &str;
    fn get_shell(&self) -> Shell;
    fn path(&self) -> PathBuf;
}

impl std::fmt::Display for dyn ShellIntegration {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{} ({})", self.get_shell(), self.path().display())
    }
}

pub trait ShellIntegrationClone {
    fn clone_box(&self) -> Box<dyn ShellIntegration>;
}

impl<T> ShellIntegrationClone for T
where
    T: 'static + ShellIntegration + Clone,
{
    fn clone_box(&self) -> Box<dyn ShellIntegration> {
        Box::new(self.clone())
    }
}

// We can now implement Clone manually by forwarding to clone_box.
impl Clone for Box<dyn ShellIntegration> {
    fn clone(&self) -> Box<dyn ShellIntegration> {
        self.clone_box()
    }
}

#[derive(Debug, Clone)]
pub struct ShellScriptShellIntegration {
    pub shell: Shell,
    pub when: When,
    pub path: PathBuf,
}

/// The shell variable `init <shell> pre` leaves the matching post script in, so the post shim
/// can evaluate it instead of launching the CLI a second time. Never exported: a child shell
/// runs its own pre.
pub fn post_script_variable(rcfile: Option<&str>) -> String {
    let suffix: String = rcfile
        .unwrap_or_default()
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() { c } else { '_' })
        .collect();
    format!("__ec_post_{suffix}")
}

fn get_prefix(s: &str) -> &str {
    match s.find('.') {
        Some(i) => &s[..i],
        None => s,
    }
}

impl ShellScriptShellIntegration {
    fn get_file_integration(&self) -> FileIntegration {
        FileIntegration {
            path: self.path.clone(),
            contents: self.get_contents(),
            #[cfg(unix)]
            mode: None,
        }
    }

    fn get_name(&self) -> Option<&str> {
        self.path.file_name().and_then(|s| s.to_str())
    }

    #[allow(clippy::needless_return)]
    fn get_contents(&self) -> String {
        let Self { shell, when, path } = self;
        let rcfile_name = path.file_name().and_then(|x| x.to_str()).map(get_prefix);
        let rcfile = match rcfile_name {
            Some(name) => format!(" --rcfile {name}"),
            None => "".into(),
        };
        // A zsh or bash pre run hands over the post script in a shell variable; evaluate it
        // instead of launching the CLI again. An older pre, or one that left it unset because
        // post owes the input method prompt, falls through to the launch.
        let wrap_post = |launch: String| match (self.shell, *when) {
            (Shell::Bash | Shell::Zsh, When::Post) => {
                let var = post_script_variable(rcfile_name);
                format!("if [ -n \"${{{var}+x}}\" ]; then eval \"${var}\"; unset {var}; else {launch}; fi")
            },
            _ => launch,
        };
        cfg_if!(
            if #[cfg(target_os = "macos")] {
                return match self.shell {
                    // Check if ~/.local/bin/{CLI_BINARY_NAME} is executable before eval
                    Shell::Bash | Shell::Zsh => wrap_post(format!("[ -x ~/.local/bin/{CLI_BINARY_NAME} ] && eval \"$(~/.local/bin/{CLI_BINARY_NAME} init {shell} {when}{rcfile})\"")),
                    Shell::Fish => format!("test -x ~/.local/bin/{CLI_BINARY_NAME}; and eval (~/.local/bin/{CLI_BINARY_NAME} init {shell} {when}{rcfile} | string split0)"),
                    Shell::Nu => "".into(),
                }
            } else {
                let add_to_path_line = match self.shell {
                    Shell::Bash | Shell::Zsh => indoc::indoc! {r#"
                        _Q_LOCAL_BIN="$HOME/.local/bin"
                        [[ ":$PATH:" != *":$_Q_LOCAL_BIN:"* ]] && PATH="${PATH:+"$PATH:"}$_Q_LOCAL_BIN"
                        unset _Q_LOCAL_BIN
                    "#},
                    Shell::Fish => "contains $HOME/.local/bin $PATH; or set -a PATH $HOME/.local/bin",
                    Shell::Nu => "",
                };

                let source_line = match self.shell {
                    Shell::Fish => format!("command -qv {CLI_BINARY_NAME}; and eval ({CLI_BINARY_NAME} init {shell} {when}{rcfile} | string split0)"),
                    Shell::Bash | Shell::Zsh => {
                        // Check that the current shell is bash
                        let bash_pre = if self.shell.is_bash() { "[ -n \"$BASH_VERSION\" ] && " } else { "" };
                        wrap_post(format!("{bash_pre}command -v {CLI_BINARY_NAME} >/dev/null 2>&1 && eval \"$({CLI_BINARY_NAME} init {shell} {when}{rcfile})\""))
                    }
                    Shell::Nu => "".into(),
                };

                return format!("{add_to_path_line}\n{source_line}\n");
            }
        );
    }
}

#[async_trait]
impl Integration for ShellScriptShellIntegration {
    async fn is_installed(&self) -> Result<()> {
        self.get_file_integration().is_installed().await
    }

    async fn install(&self) -> Result<()> {
        self.get_file_integration().install().await
    }

    async fn uninstall(&self) -> Result<()> {
        self.get_file_integration().uninstall().await
    }

    fn describe(&self) -> String {
        format!("{} {}", self.shell, self.when)
    }

    async fn migrate(&self) -> Result<()> {
        self.get_file_integration().install().await
    }
}

impl ShellIntegration for ShellScriptShellIntegration {
    fn file_name(&self) -> &str {
        self.get_name().unwrap_or("unknown_script")
    }

    fn get_shell(&self) -> Shell {
        self.shell
    }

    fn path(&self) -> PathBuf {
        self.path.clone()
    }
}

/// zsh and bash integration where we modify a dotfile with pre/post hooks that reference script
/// files.
#[derive(Debug, Clone)]
pub struct DotfileShellIntegration {
    pub shell: Shell,
    pub pre: bool,
    pub post: bool,
    pub dotfile_directory: PathBuf,
    pub dotfile_name: &'static str,
}

impl DotfileShellIntegration {
    fn dotfile_path(&self) -> PathBuf {
        self.dotfile_directory.join(self.dotfile_name)
    }

    fn script_integration(&self, when: When) -> Result<ShellScriptShellIntegration> {
        let integration_file_name = format!(
            "{}.{}.{}",
            Regex::new(r"^\.").unwrap().replace_all(self.dotfile_name, ""),
            when,
            self.shell
        );
        Ok(ShellScriptShellIntegration {
            shell: self.shell,
            when,
            path: directories::fig_data_dir()?.join("shell").join(integration_file_name),
        })
    }

    #[allow(clippy::unused_self)]
    fn description(&self, when: When) -> String {
        match when {
            When::Pre => format!("# {PRODUCT_NAME} pre block. Keep at the top of this file."),
            When::Post => format!(
                // "Near" not "at": Otty (and similar) may own the absolute end of bashrc.
                // See strip_trailing_foreign_integrations / Otty shell-integration docs.
                "# {PRODUCT_NAME} post block. Keep near the bottom of this file."
            ),
        }
    }

    fn source_text(&self, when: When) -> Result<String> {
        let home = directories::home_dir()?;
        let integration_path = self.script_integration(when)?.path;
        let path = format!("\"${{HOME}}/{}\"", integration_path.strip_prefix(home)?.display());

        match self.shell {
            Shell::Fish => Ok(format!("test -f {path}; and builtin source {path}")),
            _ => Ok(format!("[[ -f {path} ]] && builtin source {path}")),
        }
    }

    fn source_regex(&self, when: When, constrain_position: bool) -> Result<Regex> {
        let regex = format!(
            r#"{}(?:{}\n)?{}\n{{0,2}}{}"#,
            if constrain_position && when == When::Pre {
                "^"
            } else {
                ""
            },
            regex::escape(&self.description(when)),
            regex::escape(&self.source_text(when)?),
            if constrain_position && when == When::Post {
                "$"
            } else {
                ""
            },
        );
        Ok(Regex::new(&regex)?)
    }

    fn remove_from_text(&self, text: impl Into<String>, when: When) -> Result<String> {
        let source_regex = self.source_regex(when, false)?;
        Ok(source_regex.replace_all(&text.into(), "").into())
    }

    fn matches_text(&self, text: &str, when: When) -> Result<()> {
        let dotfile = self.dotfile_path();
        if !self.source_regex(when, false)?.is_match(text) {
            let message = format!("{} does not source {} integration", dotfile.display(), when);
            return Err(Error::NotInstalled(message.into()));
        }

        // Position rules differ for pre vs post:
        //
        // - Pre must stay first so ecterm can wrap the shell early.
        // - Post used to require being last. That fights Otty: for bash, Otty
        //   documents that it appends a managed block to ~/.bashrc and rewrites
        //   it to the absolute end whenever Shell Integration is (re)enabled /
        //   the app launches (https://docs.otty.sh/terminal-features/shell-integration).
        //   The block is inert unless $OTTY_SHELL_INTEGRATION is set, so it does
        //   not break our hooks — but a strict "must be last" check makes Settings
        //   forever report "needs setup" and repair loops against Otty's installer.
        //   When checking post position, strip known inert foreign trailers first.
        let text_for_position = match when {
            When::Pre => text.to_owned(),
            When::Post => strip_trailing_foreign_integrations(text),
        };
        if !self.source_regex(when, true)?.is_match(&text_for_position) {
            let position = match when {
                When::Pre => "first",
                When::Post => "last",
            };
            let message = format!(
                "{} does not source {} integration {}",
                dotfile.display(),
                when,
                position
            );
            return Err(Error::ImproperInstallation(message.into()));
        }
        Ok(())
    }

    async fn install_inner(&self) -> Result<()> {
        let dotfile = self.dotfile_path();
        let mut contents = if dotfile.exists() {
            backup_file(&dotfile, fig_util::directories::utc_backup_dir().ok())?;
            self.uninstall().await?;
            std::fs::read_to_string(&dotfile)?
        } else {
            String::new()
        };

        let original_contents = contents.clone();

        if self.pre {
            self.script_integration(When::Pre)?.install().await?;
            let (shebang, post_shebang) = split_shebang(&contents);
            contents = format!(
                "{}{}\n{}\n{}",
                shebang,
                self.description(When::Pre),
                self.source_text(When::Pre)?,
                post_shebang,
            );
        }

        if self.post {
            self.script_integration(When::Post)?.install().await?;
            // Sit just above foreign trailers instead of appending past them.
            // Otty (bash) always wants its block at the absolute end; if repair
            // shoved post below Otty, the next Otty launch would move Otty back
            // under us and Settings would flake again. Leaving Otty's trailer
            // untouched keeps both installers stable.
            // Docs: https://docs.otty.sh/terminal-features/shell-integration
            let (body, trailing) = split_trailing_foreign_integrations(&contents);
            contents = format!(
                "{}\n{}\n{}\n{}",
                body.trim_end(),
                self.description(When::Post),
                self.source_text(When::Post)?,
                trailing,
            );
        }

        if contents.ne(&original_contents) {
            write_file_atomically(&dotfile, contents.as_bytes()).with_path(self.path())?;
        }
        Ok(())
    }
}

/// Writes `contents` atomically via a same-directory temp file + rename.
/// Follows an existing symlink so dotfiles managers (stow/chezmoi/etc.) keep their links intact.
fn write_file_atomically(path: &Path, contents: &[u8]) -> std::io::Result<()> {
    use std::sync::atomic::{AtomicU64, Ordering};

    static COUNTER: AtomicU64 = AtomicU64::new(0);

    let target = match std::fs::symlink_metadata(path) {
        Ok(meta) if meta.file_type().is_symlink() => std::fs::canonicalize(path).unwrap_or_else(|_| path.to_path_buf()),
        _ => path.to_path_buf(),
    };
    let existing_perms = std::fs::metadata(&target).ok().map(|m| m.permissions());
    let parent = target.parent().unwrap_or_else(|| Path::new("."));
    let file_name = target.file_name().and_then(|n| n.to_str()).unwrap_or("dotfile");
    let pid = std::process::id();

    let (temp_path, mut temp_file) = loop {
        let seq = COUNTER.fetch_add(1, Ordering::Relaxed);
        let candidate = parent.join(format!(".{file_name}.ec-tmp-{pid}-{seq}"));
        match std::fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&candidate)
        {
            Ok(file) => break (candidate, file),
            Err(err) if err.kind() == std::io::ErrorKind::AlreadyExists => {},
            Err(err) => return Err(err),
        }
    };

    let write_result = (|| -> std::io::Result<()> {
        temp_file.write_all(contents)?;
        temp_file.sync_data()?;
        if let Some(perms) = existing_perms {
            temp_file.set_permissions(perms)?;
        }
        drop(temp_file);
        std::fs::rename(&temp_path, &target)?;
        Ok(())
    })();

    if write_result.is_err() {
        let _ = std::fs::remove_file(&temp_path);
    }

    write_result
}

#[async_trait]
impl Integration for DotfileShellIntegration {
    fn describe(&self) -> String {
        format!(
            "{}{}{} into {}",
            self.shell,
            if self.pre { " pre" } else { "" },
            if self.post { " post" } else { "" },
            self.dotfile_name,
        )
    }

    async fn install(&self) -> Result<()> {
        if self.is_installed().await.is_ok() {
            return Ok(());
        }
        self.install_inner().await?;
        Ok(())
    }

    async fn uninstall(&self) -> Result<()> {
        let dotfile = self.dotfile_path();
        if dotfile.exists() {
            let original = std::fs::read_to_string(&dotfile)?;
            let mut contents = original.clone();

            contents = Regex::new(r"(?mi)^#.*Please make sure this block is at the .* of this file.*$\n?")?
                .replace_all(&contents, "")
                .into();

            if self.pre {
                contents = self.remove_from_text(&contents, When::Pre)?;
            }

            if self.post {
                contents = self.remove_from_text(&contents, When::Post)?;
            }

            if contents != original {
                contents = contents.trim_end().to_string();
                contents.push('\n');
                write_file_atomically(&dotfile, contents.as_bytes()).with_path(self.path())?;
            }
        }

        if self.pre {
            self.script_integration(When::Pre)?.uninstall().await?;
        }

        if self.post {
            self.script_integration(When::Post)?.uninstall().await?;
        }

        Ok(())
    }

    async fn is_installed(&self) -> Result<()> {
        let dotfile = self.dotfile_path();

        let filtered_contents: String = match std::fs::read_to_string(&dotfile).with_path(&dotfile) {
            // Remove comments and empty lines.
            Ok(contents) => {
                // Check for existence of ignore flag
                if Regex::new(r"(?mi)^\s*#\s*fig ignore\s?.*$")
                    .unwrap()
                    .is_match(&contents)
                {
                    return Ok(());
                }

                Regex::new(r"(?m)^\s*(#.*)?\n")
                    .unwrap()
                    .replace_all(&contents, "")
                    .into()
            },
            Err(Error::Io(err)) if err.kind() == ErrorKind::NotFound => {
                return Err(Error::FileDoesNotExist(dotfile.into()));
            },
            Err(err) => return Err(err),
        };

        let filtered_contents = filtered_contents.trim();

        if self.pre {
            self.matches_text(filtered_contents, When::Pre)?;
            self.script_integration(When::Pre)?.is_installed().await?;
        }

        if self.post {
            self.matches_text(filtered_contents, When::Post)?;
            self.script_integration(When::Post)?.is_installed().await?;
        }

        Ok(())
    }
}

impl ShellIntegration for DotfileShellIntegration {
    fn get_shell(&self) -> Shell {
        self.shell
    }

    fn path(&self) -> PathBuf {
        self.dotfile_path()
    }

    fn file_name(&self) -> &str {
        self.dotfile_name
    }
}

/// Splits the line containing the shebang (if any) with the rest of the string.
/// If the shebang exists, the newline is included. Otherwise, an empty slice is returned.
fn split_shebang(contents: &str) -> (&str, &str) {
    if contents.starts_with("#!") {
        match contents.find('\n') {
            Some(i) => (&contents[..i + 1], &contents[i + 1..]),
            None => ("", contents),
        }
    } else {
        ("", contents)
    }
}

/// Third-party shell hooks that claim the absolute end of a dotfile.
///
/// Today this is Otty's bash (and tmux-managed zsh) integration:
/// https://docs.otty.sh/terminal-features/shell-integration
///
/// Otty's block is guarded on `$OTTY_SHELL_INTEGRATION`, so it is a no-op in
/// every other terminal. It is *not* Otty Autocomplete (a separate Fig-compatible
/// UI); coexistence here only means "don't treat their rc trailer as a broken
/// Easy Complete install."
///
/// Matched against both:
/// - raw rc files (with `# >>> otty shell integration >>>` markers), and
/// - the comment-/blank-stripped form produced by [`DotfileShellIntegration::is_installed`].
fn trailing_foreign_integration_patterns() -> &'static [&'static str] {
    &[
        // Otty — marker form written into ~/.bashrc (and tmux-managed zsh/fish rc).
        r"(?ms)\n*#\s*>>> otty shell integration >>>.*?\#\s*<<< otty shell integration <<<\s*",
        // Otty — after is_installed strips comment-only / empty lines, only the
        // guarded `if … OTTY_SHELL_INTEGRATION …; fi` body remains. Newer Otty
        // releases lead with a `[ -n "$BASH_VERSION" ] &&` / `$ZSH_VERSION` guard.
        r#"(?ms)\n*if\s+(?:\[\s+-n\s+"\$(?:BASH|ZSH)_VERSION"\s*\]\s*&&\s*)?\[\s+-n\s+"\$OTTY_SHELL_INTEGRATION"\s*\]\s*&&\s*\[\s+-r\s+"\$OTTY_SHELL_INTEGRATION/otty-integration\.(?:bash|zsh)"\s*\]\s*;\s*then\n\s*\.\s+"\$OTTY_SHELL_INTEGRATION/otty-integration\.(?:bash|zsh)"\nfi\s*"#,
    ]
}

fn foreign_integration_regexes() -> Vec<Regex> {
    trailing_foreign_integration_patterns()
        .iter()
        .map(|p| Regex::new(p).expect("foreign integration regex"))
        .collect()
}

/// Drop known third-party trailers from the end of `text` (repeat until stable).
/// Used so post's "must be last" position check ignores Otty's managed block.
fn strip_trailing_foreign_integrations(text: &str) -> String {
    let mut result = text.trim_end().to_owned();
    let patterns = foreign_integration_regexes();

    loop {
        let before_len = result.len();
        for re in &patterns {
            if let Some(m) = re.find(&result) {
                // Only peel matches that sit at EOF — never mid-file copies.
                if m.end() == result.len() {
                    result.truncate(m.start());
                    let trimmed = result.trim_end();
                    result.truncate(trimmed.len());
                }
            }
        }
        if result.len() == before_len {
            break;
        }
    }
    result
}

/// Split `(body, trailing_foreign)` so install/repair can place our post block
/// *above* Otty's trailer without rewriting or deleting Otty's installer output.
/// `trailing_foreign` keeps the exact suffix from `contents` (blank lines included).
fn split_trailing_foreign_integrations(contents: &str) -> (String, String) {
    let trimmed = contents.trim_end();
    let stripped = strip_trailing_foreign_integrations(trimmed);
    if stripped.len() == trimmed.len() {
        return (contents.to_owned(), String::new());
    }

    // `stripped` is always a prefix of `trimmed` because we only truncate from the end
    // (then trim whitespace that sat between our block and the foreign trailer).
    if let Some(rest) = trimmed.strip_prefix(&stripped) {
        if rest.is_empty() {
            return (contents.to_owned(), String::new());
        }
        let cut = stripped.len();
        // Prefer cutting inside `contents` at the same prefix length when contents starts
        // with stripped; otherwise fall back to the trimmed view.
        if contents.starts_with(&stripped) {
            return (contents[..cut].to_owned(), contents[cut..].to_owned());
        }
        return (stripped, rest.to_owned());
    }

    (contents.to_owned(), String::new())
}

#[cfg(test)]
mod test {
    use std::io::Write;
    use std::process::{Command, Stdio};

    use super::*;
    use fig_util::build::SKIP_SHELLCHECK_TESTS;

    fn run_shellcheck(source: String) {
        if SKIP_SHELLCHECK_TESTS {
            return;
        }

        let shell_arg = "--shell=bash";
        let mut child = Command::new("shellcheck")
            .args([shell_arg, "--color=always", "-"])
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .spawn()
            .unwrap();

        let mut stdin = child.stdin.take().unwrap();
        std::thread::spawn(move || {
            stdin.write_all(source.as_bytes()).unwrap();
        });

        let output = child.wait_with_output().unwrap();
        if !output.status.success() {
            let stdout = String::from_utf8(output.stdout).unwrap();
            let stderr = String::from_utf8(output.stderr).unwrap();

            if !stdout.is_empty() {
                println!("{stdout}");
            }

            if !stderr.is_empty() {
                eprintln!("{stderr}");
            }

            if stdout.contains("error") {
                panic!();
            }
        }
    }

    fn check_script(shell: Shell, when: When) {
        run_shellcheck(shell.get_fig_integration_source(&when));
    }

    #[test]
    fn shellcheck_bash_pre() {
        check_script(Shell::Bash, When::Pre);
    }

    #[test]
    fn shellcheck_bash_post() {
        check_script(Shell::Bash, When::Post);
    }

    #[test]
    fn test_split_shebang() {
        let shebang = "#!/usr/bin/env sh";
        let contents = "echo hello world";
        let with_shebang = format!("{}\n{}", shebang, contents);
        let with_shebang_no_lf = format!("{}{}", shebang, contents);
        let without_shebang = contents;
        assert_eq!(
            (format!("{shebang}\n").as_str(), contents),
            split_shebang(&with_shebang),
            "split with shebang and linefeed"
        );
        assert_eq!(
            ("", format!("{shebang}{contents}").as_str()),
            split_shebang(&with_shebang_no_lf),
            "split with shebang and no linefeed"
        );
        assert_eq!(("", contents), split_shebang(without_shebang), "split with no shebang");
    }

    #[test]
    fn test_strip_trailing_otty_marker_block() {
        let body = indoc::indoc! {r#"
            export PATH="$HOME/.local/bin:$PATH"
            [[ -f "${HOME}/Library/Application Support/easy-complete/shell/bashrc.post.bash" ]] && builtin source "${HOME}/Library/Application Support/easy-complete/shell/bashrc.post.bash"
        "#};
        let otty = indoc::indoc! {r#"

            # >>> otty shell integration >>>
            # Added by Otty — toggle in Settings > Shell > Shell Integration.
            # Inert unless launched by Otty (it sets $OTTY_SHELL_INTEGRATION).
            if [ -n "$OTTY_SHELL_INTEGRATION" ] && [ -r "$OTTY_SHELL_INTEGRATION/otty-integration.bash" ]; then
              . "$OTTY_SHELL_INTEGRATION/otty-integration.bash"
            fi
            # <<< otty shell integration <<<
        "#};
        let full = format!("{body}{otty}");
        let stripped = strip_trailing_foreign_integrations(&full);
        assert_eq!(stripped, body.trim_end());

        let (split_body, trailing) = split_trailing_foreign_integrations(&full);
        assert_eq!(split_body.trim_end(), body.trim_end());
        assert!(trailing.contains(">>> otty shell integration >>>"));
        assert!(trailing.contains("<<< otty shell integration <<<"));
    }

    #[test]
    fn test_strip_trailing_otty_comment_stripped_form() {
        // Mimics DotfileShellIntegration::is_installed after comment/blank-line filtering.
        let filtered = indoc::indoc! {r#"
            [[ -f "${HOME}/Library/Application Support/easy-complete/shell/bashrc.post.bash" ]] && builtin source "${HOME}/Library/Application Support/easy-complete/shell/bashrc.post.bash"
            if [ -n "$OTTY_SHELL_INTEGRATION" ] && [ -r "$OTTY_SHELL_INTEGRATION/otty-integration.bash" ]; then
              . "$OTTY_SHELL_INTEGRATION/otty-integration.bash"
            fi
        "#};
        let stripped = strip_trailing_foreign_integrations(filtered);
        assert!(
            stripped.ends_with("bashrc.post.bash\" ]] && builtin source \"${HOME}/Library/Application Support/easy-complete/shell/bashrc.post.bash\""),
            "post source should remain: {stripped}"
        );
        assert!(
            !stripped.contains("OTTY_SHELL_INTEGRATION"),
            "Otty trailer should be ignored for position checks: {stripped}"
        );
    }

    #[test]
    fn test_post_matches_with_otty_trailer() {
        let home = directories::home_dir().unwrap();
        let data = directories::fig_data_dir().unwrap();
        let rel = data.strip_prefix(&home).unwrap().display();
        let post_line = format!(
            "[[ -f \"${{HOME}}/{rel}/shell/bashrc.post.bash\" ]] && builtin source \"${{HOME}}/{rel}/shell/bashrc.post.bash\""
        );
        let filtered = format!(
            "{post_line}\nif [ -n \"$OTTY_SHELL_INTEGRATION\" ] && [ -r \"$OTTY_SHELL_INTEGRATION/otty-integration.bash\" ]; then\n  . \"$OTTY_SHELL_INTEGRATION/otty-integration.bash\"\nfi\n"
        );

        let integration = DotfileShellIntegration {
            shell: Shell::Bash,
            pre: false,
            post: true,
            dotfile_directory: home,
            dotfile_name: ".bashrc",
        };
        integration
            .matches_text(&filtered, When::Post)
            .expect("Otty trailer must not fail post installation status");
    }

    #[test]
    fn test_post_matches_with_guarded_otty_trailer() {
        // Newer Otty releases put a `$BASH_VERSION` / `$ZSH_VERSION` guard in front of the
        // original form.
        let home = directories::home_dir().unwrap();
        let data = directories::fig_data_dir().unwrap();
        let rel = data.strip_prefix(&home).unwrap().display();

        for (shell, dotfile_name, post_file, guard, ext) in [
            (Shell::Bash, ".bashrc", "bashrc.post.bash", "BASH_VERSION", "bash"),
            (Shell::Zsh, ".zshrc", "zshrc.post.zsh", "ZSH_VERSION", "zsh"),
        ] {
            let post_line = format!(
                "[[ -f \"${{HOME}}/{rel}/shell/{post_file}\" ]] && builtin source \"${{HOME}}/{rel}/shell/{post_file}\""
            );
            let filtered = format!(
                "{post_line}\nif [ -n \"${guard}\" ] && [ -n \"$OTTY_SHELL_INTEGRATION\" ] && [ -r \"$OTTY_SHELL_INTEGRATION/otty-integration.{ext}\" ]; then\n  . \"$OTTY_SHELL_INTEGRATION/otty-integration.{ext}\"\nfi\n"
            );

            let integration = DotfileShellIntegration {
                shell,
                pre: false,
                post: true,
                dotfile_directory: home.clone(),
                dotfile_name,
            };
            integration
                .matches_text(&filtered, When::Post)
                .unwrap_or_else(|err| panic!("guarded Otty {ext} trailer must not fail post status: {err}"));
        }
    }
}
