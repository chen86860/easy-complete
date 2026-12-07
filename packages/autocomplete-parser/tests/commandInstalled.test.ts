import {
  SETTINGS,
  executeCommand,
  executeLoginShell,
  updateSettings,
} from "@easy-complete/api-bindings-wrappers";
import { SpecLocationSource } from "@easy-complete/shared/utils";
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import { resetCaches } from "../src/caches";
import { isCommandAvailable } from "../src/commandInstalled";
import { MissingSpecError } from "../src/errors";
import { loadSubcommandCached } from "../src/loadSpec";

vi.mock("../src/loadHelpers", () => ({
  bundledSpecExists: vi.fn().mockResolvedValue(true),
  importBundledSpec: vi.fn().mockResolvedValue({
    default: {
      name: "hub",
      subcommands: [{ name: "pr" }],
    },
  }),
  importSpecFromFile: vi.fn().mockResolvedValue({
    default: {
      name: "hub",
      subcommands: [{ name: "pr" }],
    },
  }),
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
    // PATH listing should be cached across calls for the same PATH.
    expect(exec).toHaveBeenCalledTimes(1);
    expect(exec).toHaveBeenCalledWith({
      command: "ec",
      args: ["internal", "list-commands"],
      env: { PATH: "/opt/homebrew/bin:/usr/bin:/bin" },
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

describe("loadSubcommandCached with installed-command filter", () => {
  it("throws MissingSpecError for uninstalled global commands", async () => {
    const ctx = makeContext();
    await expect(
      loadSubcommandCached(
        { name: "hub", type: SpecLocationSource.GLOBAL },
        ctx,
        undefined,
        true,
      ),
    ).rejects.toBeInstanceOf(MissingSpecError);
  });

  it("loads bundled spec when command is installed or setting is off", async () => {
    const ctx = makeContext();
    const gitSpec = await loadSubcommandCached(
      { name: "git", type: SpecLocationSource.GLOBAL },
      ctx,
      undefined,
      true,
    );
    expect(gitSpec.name).toContain("hub");

    updateSettings({ [SETTINGS.ONLY_INSTALLED_COMMANDS]: false });
    const hubSpec = await loadSubcommandCached(
      { name: "hub", type: SpecLocationSource.GLOBAL },
      ctx,
      undefined,
      true,
    );
    expect(hubSpec).toBeDefined();
  });
});
