import {
  SETTINGS,
  executeCommand,
  executeLoginShell,
  updateSettings,
} from "@easy-complete/api-bindings-wrappers";
import { getCommand } from "@easy-complete/shell-parser";
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import { resetCaches } from "../src/caches";
import { isCommandAvailable } from "../src/commandInstalled";
import { MissingSpecError } from "../src/errors";
import { parseArguments } from "../src/parseArguments";

vi.mock("../src/loadHelpers", () => ({
  bundledSpecExists: vi.fn().mockResolvedValue(true),
  userSpecExists: vi.fn().mockResolvedValue(false),
  USER_SPECS_DIR: "~/Library/Application Support/easy-complete/specs/",
  LEGACY_HOME_SPECS_DIR: "~/.fig/autocomplete/build/",
  importBundledSpec: vi.fn().mockImplementation((name: string) => {
    if (name === "docker") {
      return Promise.resolve({
        default: {
          name: "docker",
          subcommands: [{ name: "compose", loadSpec: "docker-compose" }],
        },
      });
    }
    if (name === "docker-compose") {
      return Promise.resolve({
        default: {
          name: "docker-compose",
          subcommands: [{ name: "up" }],
        },
      });
    }
    return Promise.resolve({
      default: {
        name,
        subcommands: [{ name: "pr" }],
      },
    });
  }),
  importSpecFromFile: vi.fn().mockRejectedValue(new Error("no local file")),
  isDiffVersionedSpec: vi.fn().mockResolvedValue(false),
}));

vi.mock("@easy-complete/api-bindings-wrappers", async () => ({
  ...(await vi.importActual("@easy-complete/api-bindings-wrappers")),
  executeCommand: vi.fn(),
  executeLoginShell: vi.fn(),
}));

const exec = executeCommand as Mock;
const loginShell = executeLoginShell as Mock;

const makeContext = (
  overrides: Partial<Fig.ShellContext> = {},
): Fig.ShellContext => ({
  currentWorkingDirectory: "/tmp",
  currentProcess: "/bin/zsh",
  environmentVariables: {
    PATH: "/opt/homebrew/bin:/usr/bin:/bin",
  },
  sshPrefix: "",
  ...overrides,
});

beforeEach(() => {
  resetCaches();
  updateSettings({});
  delete (window as { globalSSHString?: string }).globalSSHString;
  exec.mockReset();
  loginShell.mockReset();
  exec.mockResolvedValue({
    status: 0,
    stdout: "git\ndocker\nnpm\n",
    stderr: "",
  });
  loginShell.mockResolvedValue("");
});

describe("isCommandAvailable", () => {
  it("allows commands present in PATH and skips uninstalled ones", async () => {
    const ctx = makeContext();
    await expect(isCommandAvailable("git", ctx)).resolves.toBe(true);
    await expect(isCommandAvailable("hub", ctx)).resolves.toBe(false);
    expect(exec).toHaveBeenCalledTimes(1);
    expect(exec).toHaveBeenCalledWith({
      command: "ec",
      args: ["internal", "list-commands"],
      env: { PATH: "/opt/homebrew/bin:/usr/bin:/bin" },
      cwd: undefined,
      timeout: 2000,
    });
  });

  it("includes cwd in cache key and scan args when PATH has relative or empty entries", async () => {
    const ctxA = makeContext({
      currentWorkingDirectory: "/proj-a",
      environmentVariables: { PATH: "./bin:/usr/bin" },
    });
    const ctxB = makeContext({
      currentWorkingDirectory: "/proj-b",
      environmentVariables: { PATH: "./bin:/usr/bin" },
    });
    exec
      .mockResolvedValueOnce({ status: 0, stdout: "tool-a\n", stderr: "" })
      .mockResolvedValueOnce({ status: 0, stdout: "tool-b\n", stderr: "" });

    await expect(isCommandAvailable("tool-a", ctxA)).resolves.toBe(true);
    await expect(isCommandAvailable("tool-a", ctxB)).resolves.toBe(false);
    await expect(isCommandAvailable("tool-b", ctxB)).resolves.toBe(true);
    expect(exec).toHaveBeenCalledTimes(2);
    expect(exec).toHaveBeenNthCalledWith(1, {
      command: "ec",
      args: ["internal", "list-commands", "--cwd", "/proj-a"],
      env: { PATH: "./bin:/usr/bin" },
      cwd: "/proj-a",
      timeout: 2000,
    });
  });

  it("always allows shell builtins without querying PATH", async () => {
    const ctx = makeContext();
    await expect(isCommandAvailable("cd", ctx)).resolves.toBe(true);
    await expect(isCommandAvailable("export", ctx)).resolves.toBe(true);
    await expect(isCommandAvailable("source", ctx)).resolves.toBe(true);
    expect(exec).not.toHaveBeenCalled();
  });

  it("allows lazy-loaded shell functions on PATH miss", async () => {
    loginShell.mockResolvedValueOnce("nvm\n_nvm_load\n");
    const ctx = makeContext({ currentProcess: "/bin/zsh" });
    await expect(isCommandAvailable("nvm", ctx)).resolves.toBe(true);
    expect(loginShell).toHaveBeenCalledTimes(1);
  });

  it("fails open when shell function discovery fails", async () => {
    loginShell.mockRejectedValueOnce(new Error("timeout"));
    const ctx = makeContext({ currentProcess: "/bin/zsh" });
    await expect(isCommandAvailable("nvm", ctx)).resolves.toBe(true);
  });

  it("parses bash declare -F function names", async () => {
    loginShell.mockResolvedValueOnce("declare -f conda\ndeclare -f __helper\n");
    const ctx = makeContext({ currentProcess: "/bin/bash" });
    await expect(isCommandAvailable("conda", ctx)).resolves.toBe(true);
    await expect(isCommandAvailable("hub", ctx)).resolves.toBe(false);
  });

  it("refreshes the cache when PATH changes", async () => {
    const ctx1 = makeContext({ environmentVariables: { PATH: "/usr/bin" } });
    await expect(isCommandAvailable("hub", ctx1)).resolves.toBe(false);

    exec.mockResolvedValueOnce({
      status: 0,
      stdout: "git\nhub\n",
      stderr: "",
    });
    const ctx2 = makeContext({
      environmentVariables: { PATH: "/opt/custom/bin:/usr/bin" },
    });
    await expect(isCommandAvailable("hub", ctx2)).resolves.toBe(true);
    expect(exec).toHaveBeenCalledTimes(2);
  });

  it("skips filtering in remote SSH sessions", async () => {
    const ctx = makeContext({
      environmentVariables: {
        PATH: "/usr/bin",
        SSH_CONNECTION: "1.2.3.4 12345 5.6.7.8 22",
      },
    });
    await expect(isCommandAvailable("hub", ctx)).resolves.toBe(true);
    expect(exec).not.toHaveBeenCalled();
  });

  it("skips filtering when autocomplete.onlyInstalledCommands is false", async () => {
    updateSettings({ [SETTINGS.ONLY_INSTALLED_COMMANDS]: false });
    const ctx = makeContext();
    await expect(isCommandAvailable("hub", ctx)).resolves.toBe(true);
    expect(exec).not.toHaveBeenCalled();
  });

  it("fails open when ec internal list-commands fails", async () => {
    exec.mockRejectedValueOnce(new Error("ec not found"));
    const ctx = makeContext();
    await expect(isCommandAvailable("hub", ctx)).resolves.toBe(true);
  });
});

describe("parseArguments with installed-command filter", () => {
  it("throws MissingSpecError for uninstalled top-level commands", async () => {
    const ctx = makeContext();
    const cmd = getCommand("hub ", {})!;
    await expect(parseArguments(cmd, ctx)).rejects.toBeInstanceOf(
      MissingSpecError,
    );
  });

  it("does not filter recursive loadSpec targets like docker compose -> docker-compose", async () => {
    const ctx = makeContext();
    const cmd = getCommand("docker compose ", {})!;
    const result = await parseArguments(cmd, ctx);
    expect(result.completionObj.subcommands).toHaveProperty("up");
  });

  it("re-checks availability before returning cached parser state", async () => {
    const ctx = makeContext();
    const cmd = getCommand("hub ", {})!;

    // Populate parser cache while filtering is disabled.
    updateSettings({ [SETTINGS.ONLY_INSTALLED_COMMANDS]: false });
    const cached = await parseArguments(cmd, ctx);
    expect(cached.completionObj.subcommands).toHaveProperty("pr");

    // Enabling filtering must reject instead of returning the stale cache hit.
    updateSettings({ [SETTINGS.ONLY_INSTALLED_COMMANDS]: true });
    await expect(parseArguments(cmd, ctx)).rejects.toBeInstanceOf(
      MissingSpecError,
    );
  });
});
