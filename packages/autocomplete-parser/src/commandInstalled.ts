import logger from "loglevel";
import {
  SETTINGS,
  getSetting,
  executeCommand,
  executeLoginShell,
} from "@easy-complete/api-bindings-wrappers";
import { createCache } from "./caches.js";

const PATH_CACHE_TTL_MS = 15_000;
const FUNCTION_CACHE_TTL_MS = 60_000;
const FUNCTION_QUERY_TIMEOUT_MS = 1_500;

interface TimedSet {
  values: Set<string>;
  expiresAt: number;
}

/** Executable names per `PATH` value, refreshed on `PATH` change or TTL expiry. */
const pathCache = createCache<TimedSet>();

/** Shell function names per shell process (queried lazily on PATH miss only). */
const functionCache = createCache<TimedSet>();

const inFlightPath = new Map<string, Promise<Set<string> | null>>();
const inFlightFunctions = new Map<string, Promise<Set<string> | null>>();

/**
 * Shell builtins and reserved keywords across POSIX sh, zsh, bash, and fish.
 * These do not exist as files in `$PATH` and must never be filtered out.
 */
export const SHELL_BUILTINS = new Set<string>([
  // POSIX / common builtins & keywords
  ".",
  ":",
  "[",
  "[[",
  "alias",
  "bg",
  "break",
  "builtin",
  "case",
  "cd",
  "chdir",
  "command",
  "continue",
  "declare",
  "dirs",
  "disown",
  "do",
  "done",
  "echo",
  "elif",
  "else",
  "enable",
  "esac",
  "eval",
  "exec",
  "exit",
  "export",
  "false",
  "fc",
  "fg",
  "fi",
  "for",
  "function",
  "getopts",
  "hash",
  "help",
  "history",
  "if",
  "in",
  "jobs",
  "kill",
  "let",
  "local",
  "logout",
  "popd",
  "printf",
  "pushd",
  "pwd",
  "read",
  "readonly",
  "return",
  "select",
  "set",
  "shift",
  "shopt",
  "source",
  "suspend",
  "test",
  "then",
  "time",
  "times",
  "trap",
  "true",
  "type",
  "typeset",
  "ulimit",
  "umask",
  "unalias",
  "unset",
  "until",
  "wait",
  "while",
  // zsh-specific builtins
  "autoload",
  "bindkey",
  "bye",
  "compdef",
  "emulate",
  "float",
  "functions",
  "integer",
  "noglob",
  "print",
  "rehash",
  "repeat",
  "setopt",
  "unfunction",
  "unsetopt",
  "vared",
  "whence",
  "where",
  "which",
  "zmodload",
  "zstyle",
  // bash-specific builtins
  "bind",
  "caller",
  "compgen",
  "complete",
  "compopt",
  "coproc",
  "mapfile",
  "readarray",
  // fish-specific builtins
  "abbr",
  "and",
  "argparse",
  "begin",
  "block",
  "breakpoint",
  "cdh",
  "contains",
  "count",
  "dirh",
  "emit",
  "end",
  "fish_config",
  "math",
  "nextd",
  "not",
  "or",
  "path",
  "prevd",
  "random",
  "set_color",
  "status",
  "string",
  "switch",
]);

export const onlyInstalledCommandsEnabled = (): boolean =>
  getSetting(SETTINGS.ONLY_INSTALLED_COMMANDS) !== false;

export const isRemoteSession = (context?: Fig.ShellContext): boolean => {
  const globalSSH = (
    globalThis as { window?: { globalSSHString?: string | null } }
  ).window?.globalSSHString;
  if (globalSSH) {
    return true;
  }
  if (context?.sshPrefix) {
    return true;
  }
  const env = context?.environmentVariables;
  if (env && (env.SSH_CONNECTION || env.SSH_CLIENT || env.SSH_TTY)) {
    return true;
  }
  const proc = (context?.currentProcess ?? "").toLowerCase();
  const base = proc.slice(proc.lastIndexOf("/") + 1);
  return base === "ssh" || base === "docker";
};

const hasRelativePathEntry = (pathEnv: string): boolean =>
  pathEnv.split(":").some((entry) => entry === "" || !entry.startsWith("/"));

const loadPathCommands = async (
  pathEnv: string,
  cwd?: string,
): Promise<Set<string> | null> => {
  const needsCwd = hasRelativePathEntry(pathEnv);
  const cacheKey = needsCwd ? `${pathEnv}\0${cwd ?? ""}` : pathEnv;
  const now = Date.now();
  const cached = pathCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.values;
  }

  const pending = inFlightPath.get(cacheKey);
  if (pending) {
    return pending;
  }

  const req = (async (): Promise<Set<string> | null> => {
    try {
      const args = ["internal", "list-commands"];
      if (needsCwd && cwd) {
        args.push("--cwd", cwd);
      }
      const { status, stdout } = await executeCommand({
        command: "ec",
        args,
        env: { PATH: pathEnv },
        cwd: needsCwd && cwd ? cwd : undefined,
        timeout: 2000,
      });
      if (status !== 0 || !stdout.trim()) {
        return null;
      }
      const values = new Set<string>();
      for (const line of stdout.split("\n")) {
        const name = line.trim();
        if (name) {
          values.add(name);
        }
      }
      if (values.size === 0) {
        return null;
      }
      pathCache.set(cacheKey, {
        values,
        expiresAt: Date.now() + PATH_CACHE_TTL_MS,
      });
      return values;
    } catch (err) {
      logger.warn("Failed to list installed commands from PATH", err);
      return null;
    } finally {
      inFlightPath.delete(cacheKey);
    }
  })();

  inFlightPath.set(cacheKey, req);
  return req;
};

const parseBashFunctionNames = (stdout: string): Set<string> => {
  const values = new Set<string>();
  for (const line of stdout.split("\n")) {
    // `declare -F` prints `declare -f <name>`
    const match = line.trim().match(/^declare\s+-\S+\s+(\S+)$/);
    if (match?.[1]) {
      values.add(match[1]);
    }
  }
  return values;
};

const loadShellFunctions = async (
  processName: string,
): Promise<Set<string> | null> => {
  const key = processName || "default";
  const now = Date.now();
  const cached = functionCache.get(key);
  if (cached && cached.expiresAt > now) {
    return cached.values;
  }

  const pending = inFlightFunctions.get(key);
  if (pending) {
    return pending;
  }

  const req = (async (): Promise<Set<string> | null> => {
    if (!processName) {
      return null;
    }
    try {
      let stdout = "";
      let values: Set<string>;
      if (processName.includes("zsh")) {
        stdout = await executeLoginShell({
          command: `print -rl -- \${(k)functions}`,
          executable: processName,
          timeout: FUNCTION_QUERY_TIMEOUT_MS,
        });
        values = new Set(
          stdout
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
        );
      } else if (processName.includes("bash")) {
        stdout = await executeLoginShell({
          command: "declare -F",
          executable: processName,
          timeout: FUNCTION_QUERY_TIMEOUT_MS,
        });
        values = parseBashFunctionNames(stdout);
      } else if (processName.includes("fish")) {
        stdout = await executeLoginShell({
          command: "functions -n",
          executable: processName,
          timeout: FUNCTION_QUERY_TIMEOUT_MS,
        });
        values = new Set(
          stdout
            .split(/[\n,]/)
            .map((s) => s.trim())
            .filter(Boolean),
        );
      } else {
        return null;
      }

      functionCache.set(key, {
        values,
        expiresAt: Date.now() + FUNCTION_CACHE_TTL_MS,
      });
      return values;
    } catch (err) {
      logger.debug("Failed to query shell functions", err);
      return null;
    } finally {
      inFlightFunctions.delete(key);
    }
  })();

  inFlightFunctions.set(key, req);
  return req;
};

/**
 * Returns whether a global command name is available in the user's current
 * shell environment. Fails open (returns `true`) when the setting is disabled,
 * inside a remote session, when `PATH` is unavailable, or if command discovery
 * fails.
 */
export const isCommandAvailable = async (
  name: string,
  context?: Fig.ShellContext,
): Promise<boolean> => {
  if (!onlyInstalledCommandsEnabled()) {
    return true;
  }
  if (!name || name.includes("/")) {
    return true;
  }
  if (SHELL_BUILTINS.has(name)) {
    return true;
  }
  if (isRemoteSession(context)) {
    return true;
  }

  const pathEnv = context?.environmentVariables?.PATH;
  if (!pathEnv) {
    return true;
  }

  const installed = await loadPathCommands(
    pathEnv,
    context?.currentWorkingDirectory,
  );
  if (!installed) {
    // Fail open if `ec internal list-commands` is unavailable or returned empty.
    return true;
  }
  if (installed.has(name)) {
    return true;
  }

  // Lazy fallback for shell functions (e.g. nvm, rvm, conda, sdk).
  // Fail open when function discovery itself fails or cannot identify the shell.
  const functions = await loadShellFunctions(context?.currentProcess ?? "");
  if (!functions || functions.has(name)) {
    return true;
  }

  return false;
};
