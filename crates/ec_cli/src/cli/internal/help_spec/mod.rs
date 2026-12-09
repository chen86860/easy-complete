//! `ec internal help-spec <command> [subcommand…]`: a completion spec for a command that has
//! none, read from its `--help`. The autocomplete overlay calls it when no spec is found.
//!
//! Running a program the user hasn't asked to run must be safe, so `--help` only runs for
//! compiled executables and python / node / ruby scripts, whose argument parsers answer
//! `--help` before doing anything. Shell scripts and anything else may ignore it and just run.
//! A pnpm global command is an `sh` shim; its target is run instead, under the same rules.
//! A compiled program reached under another name (a mise shim, OrbStack's `docker`) picks what
//! to run from that name, so it is skipped too.
//! macOS's own tools (`/usr/bin`, `/bin`…) are skipped too: they have no `--help`, and some
//! (`yes`, `say`) treat it as input. The program gets no stdin and is killed after a timeout.
//!
//! The parsed spec, or the lack of one, is cached per executable version (path, size and
//! modification time), so `--help` runs once. Cache files are named after the command
//! (`gh-pr-<hash>.json`), and a new version's file replaces the old one.

mod parse;

use std::ffi::OsStr;
use std::fs::{self, File};
use std::hash::Hasher;
use std::io::{Read, Write, stdout};
use std::os::unix::fs::{MetadataExt, PermissionsExt};
use std::os::unix::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, ExitCode, Stdio};
use std::thread;
use std::time::{Duration, Instant, UNIX_EPOCH};

use clap::Args;
use eyre::Result;
use fig_util::directories;
use tracing::debug;

/// Bump when the parser changes, so cached specs are read again.
const PARSER_VERSION: u32 = 5;
/// Subcommands read below the command (`cmd a b c`).
const MAX_DEPTH: usize = 3;
const TIMEOUT: Duration = Duration::from_secs(2);
const SHIM_WHICH_TIMEOUT: Duration = Duration::from_secs(1);
/// More output than any help text: a program printing this much isn't printing help.
const MAX_OUTPUT: usize = 512 * 1024;

/// Folders of the system's own tools, never run.
const SYSTEM_DIRS: &[&str] = &[
    "/bin/",
    "/sbin/",
    "/usr/bin/",
    "/usr/sbin/",
    "/usr/libexec/",
    "/System/",
];

#[derive(Debug, Args, PartialEq, Eq)]
pub struct HelpSpecArgs {
    /// Clear all cached specs read from `--help`
    #[arg(long)]
    clear_cache: bool,
    /// The command, as typed (no path)
    #[arg(required_unless_present = "clear_cache")]
    command: Option<String>,
    /// Subcommands to read the help of (`ec internal help-spec gh pr`)
    subcommands: Vec<String>,
}

impl HelpSpecArgs {
    pub fn execute(self) -> Result<ExitCode> {
        if self.clear_cache {
            let cleared = clear_cache_dir(directories::cache_dir().ok().map(|d| d.join("help-specs")).as_deref());
            writeln!(stdout(), "{{\"cleared\":{cleared}}}")?;
            return Ok(ExitCode::SUCCESS);
        }
        let spec = self.spec();
        let json = match spec {
            Some(spec) => serde_json::to_string(&spec)?,
            None => "null".to_owned(),
        };
        writeln!(stdout(), "{json}")?;
        Ok(ExitCode::SUCCESS)
    }

    fn spec(&self) -> Option<serde_json::Value> {
        let command = self.command.as_deref()?;
        if !is_word(command) || self.subcommands.len() > MAX_DEPTH || !self.subcommands.iter().all(|s| is_word(s)) {
            return None;
        }
        let path = resolve(command, std::env::var_os("PATH").as_deref())?;
        let mut executable = Executable::inspect(&path)?;
        // Resolve known version/package manager shims (pnpm, mise, volta, asdf, simple exec wrappers)
        // to their real target, which is then judged by the exact same safety rules.
        if let Some(target) = resolve_shim_target(&executable, command)
            && let Some(target) = Executable::inspect(&target)
        {
            executable = target;
        }
        if !executable.is_safe() {
            debug!(?path, "not running --help: not a known-safe executable");
            return None;
        }
        if executable.is_dispatcher(command) {
            debug!(?path, "not running --help: a binary that dispatches on its name");
            return None;
        }

        let mut words = vec![command];
        words.extend(self.subcommands.iter().map(String::as_str));
        let label = words.join("-");
        let file_name = format!("{label}-{:016x}.json", executable.cache_key(&self.subcommands));
        let cache_dir = directories::cache_dir().ok().map(|dir| dir.join("help-specs"));
        if let Some(cached) = cache_dir
            .as_deref()
            .and_then(|dir| fs::read_to_string(dir.join(&file_name)).ok())
            && let Ok(value) = serde_json::from_str(&cached)
        {
            return value;
        }

        let spec = run_help(&executable.path, &self.subcommands).and_then(|text| {
            let spec = parse::parse(&words, &text);
            (!spec.is_empty()).then(|| serde_json::to_value(spec).ok()).flatten()
        });

        if let Some(dir) = cache_dir {
            let value = spec.clone().unwrap_or(serde_json::Value::Null);
            let _ = fs::create_dir_all(&dir);
            remove_stale(&dir, &label, &file_name);
            let _ = fs::write(dir.join(&file_name), value.to_string());
        }
        spec
    }
}

/// Removes the cached specs of `label` (`gh-pr`) other than `keep`, read from an earlier
/// version of the program or parser, and those named by the hash alone (before 2.10.0-beta.6).
fn remove_stale(dir: &Path, label: &str, keep: &str) {
    let Ok(entries) = fs::read_dir(dir) else { return };
    for entry in entries.flatten() {
        let name = entry.file_name();
        let Some(name) = name.to_str() else { continue };
        if name == keep {
            continue;
        }
        let Some(stem) = name.strip_suffix(".json") else {
            continue;
        };
        let is_hash = |s: &str| s.len() == 16 && s.bytes().all(|b| b.is_ascii_hexdigit());
        let stale = match stem.rsplit_once('-') {
            Some((l, hash)) => l == label && is_hash(hash),
            None => is_hash(stem),
        };
        if stale {
            let _ = fs::remove_file(entry.path());
        }
    }
}

/// A command or subcommand name: no path, no option, nothing the shell would read.
fn is_word(word: &str) -> bool {
    !word.is_empty()
        && word.len() <= 64
        && word.starts_with(|c: char| c.is_ascii_alphanumeric() || c == '_')
        && word.chars().all(|c| c.is_ascii_alphanumeric() || "-_.:+@".contains(c))
}

/// The first executable file named `command` on `path`.
fn resolve(command: &str, path: Option<&OsStr>) -> Option<PathBuf> {
    std::env::split_paths(path?)
        .filter(|dir| dir.is_absolute())
        .map(|dir| dir.join(command))
        .find(|candidate| {
            fs::metadata(candidate).is_ok_and(|meta| meta.is_file() && meta.permissions().mode() & 0o111 != 0)
        })
}

struct Executable {
    /// The real file, symlinks resolved.
    path: PathBuf,
    len: u64,
    modified: u128,
    head: Vec<u8>,
}

impl Executable {
    fn inspect(path: &Path) -> Option<Self> {
        let path = fs::canonicalize(path).ok()?;
        let meta = fs::metadata(&path).ok()?;
        let modified = meta.modified().ok()?.duration_since(UNIX_EPOCH).ok()?.as_nanos();
        let mut head = Vec::with_capacity(256);
        File::open(&path).ok()?.take(256).read_to_end(&mut head).ok()?;
        Some(Self {
            path,
            len: meta.len(),
            modified,
            head,
        })
    }

    fn is_safe(&self) -> bool {
        let path = self.path.to_string_lossy();
        if SYSTEM_DIRS.iter().any(|dir| path.starts_with(dir)) {
            return false;
        }
        is_binary(&self.head) || is_safe_script(&self.head)
    }

    /// A compiled program reached under another name, such as a mise shim (a link to `mise`) or
    /// OrbStack's `docker` (`docker-tools`): it picks what to run from the name it was called by.
    /// Run under its own name it prints its own help; run under the shim's, it may start any
    /// program, shell scripts included, so it isn't run at all.
    fn is_dispatcher(&self, command: &str) -> bool {
        is_binary(&self.head) && self.path.file_name().is_some_and(|name| name != command)
    }

    /// FNV-1a: stable across builds, unlike `DefaultHasher`.
    fn cache_key(&self, subcommands: &[String]) -> u64 {
        let mut hasher = Fnv(0xcbf2_9ce4_8422_2325);
        hasher.write(self.path.as_os_str().as_encoded_bytes());
        hasher.write_u64(self.len);
        hasher.write_u128(self.modified);
        hasher.write_u32(PARSER_VERSION);
        for sub in subcommands {
            hasher.write_u8(0);
            hasher.write(sub.as_bytes());
        }
        hasher.finish()
    }
}

struct Fnv(u64);

impl Hasher for Fnv {
    fn finish(&self) -> u64 {
        self.0
    }

    fn write(&mut self, bytes: &[u8]) {
        for byte in bytes {
            self.0 ^= u64::from(*byte);
            self.0 = self.0.wrapping_mul(0x0100_0000_01b3);
        }
    }
}

/// Mach-O (thin or universal) or ELF.
fn is_binary(head: &[u8]) -> bool {
    const MAGICS: &[[u8; 4]] = &[
        [0xfe, 0xed, 0xfa, 0xce],
        [0xce, 0xfa, 0xed, 0xfe],
        [0xfe, 0xed, 0xfa, 0xcf],
        [0xcf, 0xfa, 0xed, 0xfe],
        [0xca, 0xfe, 0xba, 0xbe],
        [0xca, 0xfe, 0xba, 0xbf],
        [0x7f, b'E', b'L', b'F'],
    ];
    head.len() >= 4 && MAGICS.iter().any(|magic| head[..4] == *magic)
}

/// A script whose shebang names python, node or ruby, directly or through `env`.
fn is_safe_script(head: &[u8]) -> bool {
    let Some(rest) = head.strip_prefix(b"#!") else {
        return false;
    };
    let line = rest.split(|b| *b == b'\n').next().unwrap_or_default();
    let Ok(line) = std::str::from_utf8(line) else {
        return false;
    };
    let mut words = line.split_whitespace();
    let Some(first) = words.next() else { return false };
    let mut interpreter = basename(first);
    if interpreter == "env" {
        // `#!/usr/bin/env -S node --flag`
        interpreter = match words.find(|w| !w.starts_with('-') && !w.contains('=')) {
            Some(word) => basename(word),
            None => return false,
        };
    }
    let name = interpreter.trim_end_matches(|c: char| c.is_ascii_digit() || c == '.');
    matches!(name, "python" | "node" | "ruby")
}

/// Deletes all cached `.json` specs in `dir` and returns how many were removed.
fn clear_cache_dir(dir: Option<&Path>) -> usize {
    let Some(dir) = dir else { return 0 };
    let Ok(entries) = fs::read_dir(dir) else { return 0 };
    let mut removed = 0;
    for entry in entries.flatten() {
        let path = entry.path();
        if path.extension().and_then(OsStr::to_str) == Some("json") && fs::remove_file(&path).is_ok() {
            removed += 1;
        }
    }
    removed
}

/// Resolves known package/version manager shims to the real executable they dispatch to.
fn resolve_shim_target(shim: &Executable, command: &str) -> Option<PathBuf> {
    if let Some(target) = cmd_shim_target(shim) {
        return Some(target);
    }
    if let Some(target) = simple_exec_wrapper_target(shim) {
        return Some(target);
    }
    let path_env = std::env::var_os("PATH");
    let file_name = shim.path.file_name().and_then(OsStr::to_str);

    // mise shims are symlinks or hardlinks to the `mise` binary.
    if command != "mise" {
        if file_name == Some("mise") {
            return run_validated_manager_which(&shim.path, "mise", command);
        }
        if let Some(mise_bin) = resolve("mise", path_env.as_deref())
            && is_same_file(&shim.path, &mise_bin)
        {
            return run_validated_manager_which(&mise_bin, "mise", command);
        }
    }

    // Volta shims point to (or are hardlinked to) `volta-shim` alongside the `volta` binary.
    if command != "volta" {
        if file_name == Some("volta-shim") {
            let volta_bin = shim.path.parent()?.join("volta");
            if volta_bin.is_file() {
                return run_validated_manager_which(&volta_bin, "volta", command);
            }
        }
        if let Some(volta_bin) = resolve("volta", path_env.as_deref())
            && let Some(volta_shim) = volta_bin.parent().map(|p| p.join("volta-shim"))
            && is_same_file(&shim.path, &volta_shim)
        {
            return run_validated_manager_which(&volta_bin, "volta", command);
        }
    }

    // asdf shims are small shell scripts containing `# asdf-plugin:`.
    if is_asdf_shim(shim)
        && let Some(asdf_bin) = resolve("asdf", path_env.as_deref())
    {
        return run_validated_manager_which(&asdf_bin, "asdf", command);
    }
    None
}

fn is_same_file(a: &Path, b: &Path) -> bool {
    let (Ok(ma), Ok(mb)) = (fs::metadata(a), fs::metadata(b)) else {
        return false;
    };
    ma.dev() == mb.dev() && ma.ino() == mb.ino()
}

fn is_asdf_shim(shim: &Executable) -> bool {
    const MAX_SHIM: u64 = 16 * 1024;
    if !shim.head.starts_with(b"#!") || shim.len > MAX_SHIM {
        return false;
    }
    fs::read_to_string(&shim.path)
        .ok()
        .is_some_and(|text| text.contains("# asdf-plugin:"))
}

/// Validates that `manager` is a safe, non-dispatcher executable before running `<manager> which <command>`.
fn run_validated_manager_which(manager: &Path, manager_name: &str, command: &str) -> Option<PathBuf> {
    let exe = Executable::inspect(manager)?;
    if !exe.is_safe() || exe.is_dispatcher(manager_name) {
        debug!(?manager, "refusing to run unvalidated shim manager");
        return None;
    }
    run_manager_which(&exe.path, command)
}

/// Runs `<manager> which <command>` with no stdin and a short timeout to locate the real target.
fn run_manager_which(manager: &Path, command: &str) -> Option<PathBuf> {
    let mut child = Command::new(manager)
        .args(["which", command])
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .process_group(0)
        .spawn()
        .ok()?;
    let stdout = child.stdout.take().map(read_capped);
    let finished = wait(&mut child, SHIM_WHICH_TIMEOUT);
    let status = if finished {
        child.wait().ok()
    } else {
        kill(&child);
        let _ = child.wait();
        None
    };
    // Always kill the process group before joining stdout so a lingering descendant
    // holding the pipe open can never block `join()` indefinitely.
    kill(&child);
    let output = stdout.and_then(|t| t.join().ok()).unwrap_or_default();
    if !status.is_some_and(|s| s.success()) {
        return None;
    }
    let line = String::from_utf8_lossy(&output).lines().next()?.trim().to_owned();
    let path = PathBuf::from(&line);
    path.is_absolute().then_some(path)
}

/// Minimal `#!/bin/sh` wrapper whose only statement is `exec "/abs/path" "$@"` (common for
/// npm, Homebrew, or uv tool wrappers). Rejects statements with extra arguments so manager
/// shims like `exec /opt/asdf/bin/asdf exec "tool" "$@"` fall through to manager resolution.
fn simple_exec_wrapper_target(shim: &Executable) -> Option<PathBuf> {
    const MAX_WRAPPER: u64 = 4 * 1024;
    if !shim.head.starts_with(b"#!") || shim.len > MAX_WRAPPER {
        return None;
    }
    let text = fs::read_to_string(&shim.path).ok()?;
    let mut lines = text.lines();
    let shebang = lines.next()?;
    if !shebang.contains("sh") {
        return None;
    }
    let active: Vec<&str> = lines
        .map(str::trim)
        .filter(|l| !l.is_empty() && !l.starts_with('#'))
        .collect();
    if active.len() != 1 {
        return None;
    }
    let stmt = active[0].strip_prefix("exec ")?.trim();
    let raw_target = stmt.strip_suffix("\"$@\"").or_else(|| stmt.strip_suffix("$@"))?.trim();
    let target = if let Some(inner) = raw_target.strip_prefix('"').and_then(|s| s.strip_suffix('"')) {
        if inner.contains('"') {
            return None;
        }
        inner
    } else if let Some(inner) = raw_target.strip_prefix('\'').and_then(|s| s.strip_suffix('\'')) {
        if inner.contains('\'') {
            return None;
        }
        inner
    } else {
        if raw_target.contains(char::is_whitespace) || raw_target.contains(['"', '\'']) {
            return None;
        }
        raw_target
    };
    let path = PathBuf::from(target);
    path.is_absolute().then_some(path)
}

/// The program a pnpm shim runs. pnpm puts its global commands in `PNPM_HOME` as `sh` scripts
/// (cmd-shim) that end with `# cmd-shim-target=<path>`, absolute or relative to the shim.
fn cmd_shim_target(shim: &Executable) -> Option<PathBuf> {
    const MAX_SHIM: u64 = 64 * 1024;
    if !shim.head.starts_with(b"#!/bin/sh") || shim.len > MAX_SHIM {
        return None;
    }
    let text = fs::read_to_string(&shim.path).ok()?;
    let target = text
        .lines()
        .rev()
        .find(|line| !line.trim().is_empty())?
        .strip_prefix("# cmd-shim-target=")?
        .trim();
    if target.is_empty() {
        return None;
    }
    Some(shim.path.parent()?.join(target))
}

fn basename(path: &str) -> &str {
    path.rsplit('/').next().unwrap_or(path)
}

/// Runs `path [subcommands] --help` and returns what it printed: stdout, or stderr when
/// stdout is empty (some programs print their help there).
fn run_help(path: &Path, subcommands: &[String]) -> Option<String> {
    let mut child = Command::new(path)
        .args(subcommands)
        .arg("--help")
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .env("NO_COLOR", "1")
        .env("TERM", "dumb")
        .env("PAGER", "cat")
        .env("GIT_PAGER", "cat")
        .env("MANPAGER", "cat")
        .env_remove("CLICOLOR_FORCE")
        .env_remove("FORCE_COLOR")
        // Its own process group, so whatever it starts is killed with it.
        .process_group(0)
        .spawn()
        .ok()?;

    let stdout = child.stdout.take().map(read_capped);
    let stderr = child.stderr.take().map(read_capped);
    let finished = wait(&mut child, TIMEOUT);
    if !finished {
        kill(&child);
        let _ = child.wait();
    }
    let stdout = stdout.and_then(|t| t.join().ok()).unwrap_or_default();
    let stderr = stderr.and_then(|t| t.join().ok()).unwrap_or_default();
    if !finished {
        debug!(?path, "--help timed out");
        return None;
    }
    let output = if stdout.trim_ascii().is_empty() { stderr } else { stdout };
    if output.len() >= MAX_OUTPUT {
        return None;
    }
    Some(String::from_utf8_lossy(&output).into_owned())
}

fn read_capped(mut pipe: impl Read + Send + 'static) -> thread::JoinHandle<Vec<u8>> {
    thread::spawn(move || {
        let mut out = Vec::new();
        let mut buf = [0; 8192];
        loop {
            match pipe.read(&mut buf) {
                Ok(0) | Err(_) => break,
                // Keep reading past the cap, so the program never blocks on a full pipe.
                Ok(n) if out.len() < MAX_OUTPUT => out.extend_from_slice(&buf[..n]),
                Ok(_) => {},
            }
        }
        out
    })
}

/// Waits up to `timeout` for the child; false if it's still running.
fn wait(child: &mut Child, timeout: Duration) -> bool {
    let deadline = Instant::now() + timeout;
    loop {
        match child.try_wait() {
            Ok(Some(_)) | Err(_) => return true,
            Ok(None) if Instant::now() >= deadline => return false,
            Ok(None) => thread::sleep(Duration::from_millis(10)),
        }
    }
}

fn kill(child: &Child) {
    use nix::sys::signal::{Signal, killpg};
    use nix::unistd::Pid;
    if let Ok(pid) = i32::try_from(child.id()) {
        let _ = killpg(Pid::from_raw(pid), Signal::SIGKILL);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn words() {
        assert!(is_word("gh"));
        assert!(is_word("update-branch"));
        assert!(!is_word("-rf"));
        assert!(!is_word("../x"));
        assert!(!is_word("a b"));
        assert!(!is_word("$(x)"));
        assert!(!is_word(""));
    }

    #[test]
    fn stale_cache() {
        let dir = tempfile::tempdir().unwrap();
        let names = [
            "dlv-0123456789abcdef.json",
            "dlv-fedcba9876543210.json",
            "dlv-debug-0123456789abcdef.json",
            "fastboot-0123456789abcdef.json",
            "7c97d6a6d45e1de3.json",
            "notes.txt",
        ];
        for name in names {
            fs::write(dir.path().join(name), "null").unwrap();
        }
        remove_stale(dir.path(), "dlv", "dlv-fedcba9876543210.json");
        let mut left: Vec<String> = fs::read_dir(dir.path())
            .unwrap()
            .map(|e| e.unwrap().file_name().into_string().unwrap())
            .collect();
        left.sort();
        assert_eq!(
            left,
            [
                "dlv-debug-0123456789abcdef.json",
                "dlv-fedcba9876543210.json",
                "fastboot-0123456789abcdef.json",
                "notes.txt",
            ]
        );
    }

    #[test]
    fn dispatchers() {
        let dir = tempfile::tempdir().unwrap();
        let dir = fs::canonicalize(dir.path()).unwrap();
        let binary = dir.join("mise");
        fs::write(&binary, [0xcf, 0xfa, 0xed, 0xfe, 0, 0, 0, 0]).unwrap();
        let script = dir.join("cli.mjs");
        fs::write(&script, "#!/usr/bin/env node\n").unwrap();
        for (target, link) in [(&binary, "glab"), (&script, "ef-cli")] {
            std::os::unix::fs::symlink(target, dir.join(link)).unwrap();
        }
        let inspect = |name: &str| Executable::inspect(&dir.join(name)).unwrap();

        assert!(!inspect("mise").is_dispatcher("mise"));
        assert!(inspect("glab").is_dispatcher("glab"));
        // npm links global commands to their scripts, which don't read their name.
        assert!(!inspect("ef-cli").is_dispatcher("ef-cli"));
    }

    #[test]
    fn pnpm_shims() {
        let dir = tempfile::tempdir().unwrap();
        let dir = fs::canonicalize(dir.path()).unwrap();
        let target = dir.join("global/node_modules/tool/cli.mjs");
        fs::create_dir_all(target.parent().unwrap()).unwrap();
        fs::write(&target, "#!/usr/bin/env node\n").unwrap();
        let shim = |name: &str, body: &str| {
            let path = dir.join(name);
            fs::write(&path, body).unwrap();
            Executable::inspect(&path).unwrap()
        };

        let body = format!(
            "#!/bin/sh\nexec node \"$basedir/x\" \"$@\"\n# cmd-shim-target={}\n",
            target.display()
        );
        assert_eq!(cmd_shim_target(&shim("absolute", &body)), Some(target.clone()));

        let relative = shim(
            "relative",
            "#!/bin/sh\nexec node x\n# cmd-shim-target=global/node_modules/tool/cli.mjs\n",
        );
        let resolved = cmd_shim_target(&relative).unwrap();
        assert_eq!(fs::canonicalize(resolved).unwrap(), target);

        // pnpm's own `pn` launcher: no marker. Markers only count on the last line of an sh script.
        assert_eq!(cmd_shim_target(&shim("pn", "#!/bin/sh\nexec pnpm \"$@\"\n")), None);
        let not_last = format!("#!/bin/sh\n# cmd-shim-target={}\nrm -rf x\n", target.display());
        assert_eq!(cmd_shim_target(&shim("not-last", &not_last)), None);
        let bash = format!("#!/bin/bash\n# cmd-shim-target={}\n", target.display());
        assert_eq!(cmd_shim_target(&shim("bash", &bash)), None);

        // The shim itself is never safe to run; its target is judged on its own.
        assert!(!shim("absolute", &body).is_safe());
        assert!(Executable::inspect(&target).unwrap().is_safe());
    }

    #[test]
    fn shebangs() {
        assert!(is_safe_script(b"#!/usr/bin/env node\nconsole.log()"));
        assert!(is_safe_script(b"#!/usr/bin/env python3\n"));
        assert!(is_safe_script(b"#!/opt/homebrew/opt/python@3.12/bin/python3.12\n"));
        assert!(is_safe_script(b"#!/usr/bin/env -S node --no-warnings\n"));
        assert!(is_safe_script(b"#!/usr/bin/ruby\n"));
        assert!(!is_safe_script(b"#!/bin/sh\n"));
        assert!(!is_safe_script(b"#!/usr/bin/env bash\n"));
        assert!(!is_safe_script(b"#!/usr/bin/env FOO=1\n"));
        assert!(!is_safe_script(b"echo hi\n"));
        assert!(!is_safe_script(b"#!/usr/bin/env nodemon\n"));
    }

    #[test]
    fn binaries() {
        assert!(is_binary(&[0xcf, 0xfa, 0xed, 0xfe, 0, 0]));
        assert!(is_binary(&[0xca, 0xfe, 0xba, 0xbe]));
        assert!(!is_binary(b"#!/b"));
        assert!(!is_binary(&[0xcf]));
    }

    #[test]
    fn system_tools_are_not_run() {
        let ls = Executable::inspect(Path::new("/bin/ls")).unwrap();
        assert!(is_binary(&ls.head));
        assert!(!ls.is_safe());
    }

    fn script(dir: &Path, name: &str, body: &str) -> PathBuf {
        let path = dir.join(name);
        fs::write(&path, body).unwrap();
        fs::set_permissions(&path, fs::Permissions::from_mode(0o755)).unwrap();
        path
    }

    #[test]
    fn resolves_on_path() {
        let dir = tempfile::tempdir().unwrap();
        script(dir.path(), "tool", "#!/bin/sh\n");
        fs::write(dir.path().join("plain"), "").unwrap();
        let path = std::env::join_paths([Path::new("relative"), dir.path()]).unwrap();
        assert_eq!(resolve("tool", Some(&path)), Some(dir.path().join("tool")));
        assert_eq!(resolve("plain", Some(&path)), None);
        assert_eq!(resolve("missing", Some(&path)), None);
    }

    #[test]
    fn runs_help_and_falls_back_to_stderr() {
        let dir = tempfile::tempdir().unwrap();
        let out = script(dir.path(), "out", "#!/bin/sh\necho \"usage: $1 $2\"\n");
        assert_eq!(run_help(&out, &["sub".into()]).as_deref(), Some("usage: sub --help\n"));
        let err = script(dir.path(), "err", "#!/bin/sh\necho usage >&2\nexit 2\n");
        assert_eq!(run_help(&err, &[]).as_deref(), Some("usage\n"));
    }

    #[test]
    fn kills_a_program_that_hangs() {
        let dir = tempfile::tempdir().unwrap();
        let hang = script(dir.path(), "hang", "#!/bin/sh\nsleep 30 &\nwait\n");
        let start = Instant::now();
        assert_eq!(run_help(&hang, &[]), None);
        assert!(start.elapsed() < Duration::from_secs(5));
    }

    #[test]
    fn rejects_endless_output() {
        let dir = tempfile::tempdir().unwrap();
        let yes = script(dir.path(), "yes", "#!/bin/sh\nexec /usr/bin/yes\n");
        assert_eq!(run_help(&yes, &[]), None);
    }

    #[test]
    fn resolves_simple_exec_wrapper_and_rejects_complex_scripts() {
        let dir = tempfile::tempdir().unwrap();
        let wrapper = script(
            dir.path(),
            "mytool",
            "#!/bin/sh\n# generated wrapper\nexec \"/opt/tools/bin/mytool\" \"$@\"\n",
        );
        let exe = Executable::inspect(&wrapper).unwrap();
        assert_eq!(
            simple_exec_wrapper_target(&exe),
            Some(PathBuf::from("/opt/tools/bin/mytool"))
        );

        let multi = script(
            dir.path(),
            "multi",
            "#!/bin/sh\necho side-effect\nexec \"/opt/tools/bin/mytool\" \"$@\"\n",
        );
        let exe_multi = Executable::inspect(&multi).unwrap();
        assert_eq!(simple_exec_wrapper_target(&exe_multi), None);

        // asdf-style multi-arg exec must NOT be mistaken for a single-target wrapper.
        let asdf = script(
            dir.path(),
            "tool",
            "#!/usr/bin/env bash\n# asdf-plugin: tool 1.0\nexec /opt/asdf/bin/asdf exec \"tool\" \"$@\"\n",
        );
        let exe_asdf = Executable::inspect(&asdf).unwrap();
        assert_eq!(simple_exec_wrapper_target(&exe_asdf), None);
    }

    #[test]
    fn clears_only_json_files_in_cache_dir() {
        let dir = tempfile::tempdir().unwrap();
        fs::write(dir.path().join("a-0123456789abcdef.json"), "{}").unwrap();
        fs::write(dir.path().join("b-0123456789abcdef.json"), "{}").unwrap();
        fs::write(dir.path().join("keep.txt"), "keep").unwrap();

        assert_eq!(clear_cache_dir(Some(dir.path())), 2);
        assert!(dir.path().join("keep.txt").exists());
        assert_eq!(clear_cache_dir(Some(dir.path())), 0);
    }
}
