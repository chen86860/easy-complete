//! `ec internal list-commands`: prints the executable names found across `PATH`,
//! one per line, deduplicated. Used by the autocomplete parser to avoid loading
//! bundled specs for CLIs that are not installed locally.

use std::collections::HashSet;
use std::ffi::OsStr;
use std::fs;
use std::io::{BufWriter, Write, stdout};
use std::os::unix::fs::PermissionsExt;
use std::path::PathBuf;
use std::process::ExitCode;

use clap::Args;
use eyre::Result;

#[derive(Debug, Args, PartialEq, Eq)]
pub struct ListCommandsArgs {
    /// Override `PATH` instead of reading from the process environment.
    #[arg(long)]
    pub path: Option<String>,
    /// Working directory used to resolve empty or relative `PATH` entries.
    #[arg(long)]
    pub cwd: Option<PathBuf>,
}

impl ListCommandsArgs {
    pub fn execute(self) -> Result<ExitCode> {
        let path_env = match self.path {
            Some(p) => std::ffi::OsString::from(p),
            None => std::env::var_os("PATH").unwrap_or_default(),
        };
        let cwd = self.cwd.or_else(|| std::env::current_dir().ok());
        let names = collect_executables(&path_env, cwd.as_deref());
        let out = stdout();
        let mut writer = BufWriter::new(out.lock());
        for name in names {
            writeln!(writer, "{name}")?;
        }
        writer.flush()?;
        Ok(ExitCode::SUCCESS)
    }
}

fn collect_executables(path_env: &OsStr, cwd: Option<&std::path::Path>) -> Vec<String> {
    let mut seen_dirs = HashSet::<PathBuf>::new();
    let mut seen_names = HashSet::<String>::new();
    let mut result = Vec::new();

    for raw_dir in std::env::split_paths(path_env) {
        // POSIX: an empty PATH component refers to the current working directory.
        let dir = if raw_dir.as_os_str().is_empty() {
            match cwd {
                Some(c) => c.to_path_buf(),
                None => PathBuf::from("."),
            }
        } else if raw_dir.is_relative() {
            match cwd {
                Some(c) => c.join(&raw_dir),
                None => raw_dir,
            }
        } else {
            raw_dir
        };
        if !seen_dirs.insert(dir.clone()) {
            continue;
        }
        let Ok(entries) = fs::read_dir(&dir) else {
            continue;
        };
        for entry in entries.flatten() {
            let file_name = entry.file_name();
            let Some(name) = file_name.to_str() else {
                continue;
            };
            if name.is_empty() || seen_names.contains(name) {
                continue;
            }
            // Follow symlinks so executable symlinks (e.g. Homebrew shims) are included.
            let Ok(meta) = fs::metadata(entry.path()) else {
                continue;
            };
            if meta.is_file() && (meta.permissions().mode() & 0o111 != 0) {
                seen_names.insert(name.to_owned());
                result.push(name.to_owned());
            }
        }
    }

    result
}

#[cfg(test)]
mod tests {
    use std::ffi::OsString;
    use std::os::unix::fs::symlink;

    use super::*;

    fn make_exec(path: &std::path::Path) {
        fs::write(path, b"#!/bin/sh\n").unwrap();
        let mut perms = fs::metadata(path).unwrap().permissions();
        perms.set_mode(0o755);
        fs::set_permissions(path, perms).unwrap();
    }

    #[test]
    fn collects_executables_and_symlinks_only() {
        let dir1 = tempfile::tempdir().unwrap();
        let dir2 = tempfile::tempdir().unwrap();
        let target_dir = tempfile::tempdir().unwrap();

        make_exec(&dir1.path().join("alpha"));
        fs::write(dir1.path().join("not-exec"), b"plain").unwrap();
        fs::create_dir(dir1.path().join("subdir")).unwrap();

        let real_bin = target_dir.path().join("real-beta");
        make_exec(&real_bin);
        symlink(&real_bin, dir2.path().join("beta")).unwrap();
        // Duplicate command name in second dir should only appear once.
        make_exec(&dir2.path().join("alpha"));
        // Dangling symlink must be skipped.
        symlink(target_dir.path().join("missing"), dir2.path().join("broken")).unwrap();

        let joined = std::env::join_paths([dir1.path(), dir2.path(), dir1.path()]).unwrap();
        let mut names = collect_executables(&joined, None);
        names.sort();
        assert_eq!(names, vec!["alpha", "beta"]);
    }

    #[test]
    fn resolves_empty_and_relative_path_entries_against_cwd() {
        let cwd = tempfile::tempdir().unwrap();
        let rel_bin = cwd.path().join("bin");
        fs::create_dir(&rel_bin).unwrap();
        make_exec(&cwd.path().join("cwd-tool"));
        make_exec(&rel_bin.join("rel-tool"));

        // Leading empty entry `:` means cwd; `./bin` resolves under cwd.
        let path_env = OsString::from(":./bin:/nonexistent/ec-test-dir-xyz");
        let mut names = collect_executables(&path_env, Some(cwd.path()));
        names.sort();
        assert_eq!(names, vec!["cwd-tool", "rel-tool"]);
    }

    #[test]
    fn handles_missing_dirs() {
        let empty = tempfile::tempdir().unwrap();
        let names = collect_executables(&OsString::from("/nonexistent/ec-test-dir-xyz"), Some(empty.path()));
        assert!(names.is_empty());
    }
}
