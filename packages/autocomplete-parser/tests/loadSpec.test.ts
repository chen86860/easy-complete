import logger from "loglevel";
import { SETTINGS, updateSettings } from "@easy-complete/api-bindings-wrappers";
import { SpecLocationSource } from "@easy-complete/shared/utils";
import {
  getSpecPath,
  loadFigSubcommand,
  loadSubcommandCached,
} from "../src/loadSpec";
import * as loadHelpers from "../src/loadHelpers";
import { resetCaches } from "../src/caches";
import {
  expect,
  it,
  beforeAll,
  describe,
  beforeEach,
  vi,
  Mock,
  afterEach,
} from "vitest";

const { importSpecFromFile } = loadHelpers;

vi.mock("../src/loadHelpers", () => ({
  importSpecFromFile: vi
    .fn()
    .mockResolvedValue({ default: { name: "loadFromFile" } }),
  importBundledSpec: vi
    .fn()
    .mockResolvedValue({ default: { name: "loadFromBundle" } }),
  bundledSpecExists: vi.fn().mockResolvedValue(false),
  userSpecExists: vi.fn().mockResolvedValue(false),
  USER_SPECS_DIR: "~/Library/Application Support/easy-complete/specs/",
  getPrivateSpec: vi.fn().mockReturnValue(undefined),
  isDiffVersionedSpec: vi.fn(),
}));

vi.mock("@easy-complete/api-bindings-wrappers", async () => ({
  ...(await vi.importActual("@easy-complete/api-bindings-wrappers")),
  executeCommand: vi.fn(),
}));

// Removed unused legacy FIG_DIR constant; home specs load from USER_SPECS_DIR.

beforeAll(() => {
  updateSettings({});
});

describe("getSpecPath", () => {
  const cwd = "test_cwd";

  it("works", async () => {
    expect(await getSpecPath("git", cwd)).toEqual({
      type: SpecLocationSource.GLOBAL,
      name: "git",
    });
  });

  it("works for specs containing a slash in the name", async () => {
    expect(
      await getSpecPath("@withfig/autocomplete-tools", cwd, false),
    ).toEqual({
      type: SpecLocationSource.GLOBAL,
      name: "@withfig/autocomplete-tools",
    });
  });

  it("works for scripts containing a slash in the name", async () => {
    expect(await getSpecPath("@withfig/autocomplete-tools", cwd)).toEqual({
      type: SpecLocationSource.LOCAL,
      name: "autocomplete-tools",
      path: `${cwd}/@withfig/`,
    });
  });

  it("works properly with local commands", async () => {
    expect(await getSpecPath("./test", cwd)).toEqual({
      type: SpecLocationSource.LOCAL,
      name: "test",
      path: `${cwd}/`,
    });
    expect(await getSpecPath("~/test", cwd)).toEqual({
      type: SpecLocationSource.LOCAL,
      path: `~/`,
      name: "test",
    });
    expect(await getSpecPath("/test", cwd)).toEqual({
      type: SpecLocationSource.LOCAL,
      path: `/`,
      name: "test",
    });
    expect(await getSpecPath("/dir/test", cwd)).toEqual({
      type: SpecLocationSource.LOCAL,
      path: `/dir/`,
      name: "test",
    });
    expect(await getSpecPath("~/dir/test", cwd)).toEqual({
      type: SpecLocationSource.LOCAL,
      path: `~/dir/`,
      name: "test",
    });
    expect(await getSpecPath("./dir/test", cwd)).toEqual({
      type: SpecLocationSource.LOCAL,
      path: `${cwd}/dir/`,
      name: "test",
    });
  });

  it("works properly with ? commands", async () => {
    expect(await getSpecPath("?", cwd)).toEqual({
      type: SpecLocationSource.LOCAL,
      path: `${cwd}/`,
      name: "_shortcuts",
    });
  });

  it("works properly with + commands", async () => {
    expect(await getSpecPath("+", cwd)).toEqual({
      type: SpecLocationSource.LOCAL,
      name: "+",
      path: "~/",
    });
  });
});

describe("loadFigSubcommand", () => {
  window.URL.createObjectURL = vi.fn();

  beforeEach(() => {
    (loadHelpers.isDiffVersionedSpec as Mock).mockResolvedValue(false);
    (loadHelpers.bundledSpecExists as Mock).mockResolvedValue(false);
    (loadHelpers.userSpecExists as Mock).mockResolvedValue(false);
    (loadHelpers.importSpecFromFile as Mock).mockResolvedValue({
      default: { name: "loadFromFile" },
    });
    updateSettings({});
  });

  afterEach(() => {
    (loadHelpers.isDiffVersionedSpec as Mock).mockClear();
    (loadHelpers.bundledSpecExists as Mock).mockClear();
    (loadHelpers.userSpecExists as Mock).mockClear();
    (loadHelpers.importBundledSpec as Mock).mockClear();
  });

  it("works with expected input", async () => {
    (loadHelpers.userSpecExists as Mock).mockResolvedValue(true);
    const result = await loadFigSubcommand({
      name: "path",
      type: SpecLocationSource.LOCAL,
    });
    expect(loadHelpers.isDiffVersionedSpec).toHaveBeenCalledTimes(1);
    expect(result.name).toBe("loadFromFile");
  });

  it("works in dev mode", async () => {
    const devPath = "~/some-folder/";
    const specLocation: Fig.SpecLocation = {
      name: "git",
      type: SpecLocationSource.LOCAL,
    };

    (loadHelpers.userSpecExists as Mock).mockResolvedValue(true);
    updateSettings({
      [SETTINGS.DEV_COMPLETIONS_FOLDER]: devPath,
      [SETTINGS.DEV_MODE_NPM]: false,
      [SETTINGS.DEV_MODE]: false,
    });
    await loadFigSubcommand(specLocation);
    expect(importSpecFromFile).toHaveBeenLastCalledWith(
      "git",
      loadHelpers.USER_SPECS_DIR,
      logger,
    );

    updateSettings({
      [SETTINGS.DEV_COMPLETIONS_FOLDER]: devPath,
      [SETTINGS.DEV_MODE_NPM]: true,
      [SETTINGS.DEV_MODE]: false,
    });
    await loadFigSubcommand(specLocation);
    expect(importSpecFromFile).toHaveBeenLastCalledWith("git", devPath, logger);

    updateSettings({
      [SETTINGS.DEV_COMPLETIONS_FOLDER]: devPath,
      [SETTINGS.DEV_MODE_NPM]: false,
      [SETTINGS.DEV_MODE]: true,
    });
    await loadFigSubcommand(specLocation);
    expect(importSpecFromFile).toHaveBeenLastCalledWith("git", devPath, logger);

    updateSettings({
      [SETTINGS.DEV_COMPLETIONS_FOLDER]: "~/some-folder/",
      [SETTINGS.DEV_MODE_NPM]: false,
      [SETTINGS.DEV_MODE]: true,
    });
    await loadFigSubcommand(specLocation);
    expect(importSpecFromFile).toHaveBeenLastCalledWith("git", devPath, logger);

    expect(loadHelpers.isDiffVersionedSpec).toHaveBeenCalledTimes(4);
  });

  it("refuses untrusted project-local specs outside dev mode", async () => {
    (importSpecFromFile as Mock).mockClear();

    await expect(
      loadFigSubcommand({
        name: "_shortcuts",
        type: SpecLocationSource.LOCAL,
        path: "/tmp/untrusted-repo/",
      }),
    ).rejects.toThrow("No spec found");

    await expect(
      loadFigSubcommand({
        name: "script",
        type: SpecLocationSource.LOCAL,
        path: "/Users/alice/cloned-repo/",
      }),
    ).rejects.toThrow("No spec found");

    expect(importSpecFromFile).not.toHaveBeenCalled();
  });

  it("refuses path traversal in local and home-fallback spec names", async () => {
    (importSpecFromFile as Mock).mockClear();

    await expect(
      loadFigSubcommand({
        name: "evil",
        type: SpecLocationSource.LOCAL,
        path: "~/../untrusted/",
      }),
    ).rejects.toThrow("No spec found");

    await expect(
      loadFigSubcommand({
        name: "../evil",
        type: SpecLocationSource.LOCAL,
        path: "~/",
      }),
    ).rejects.toThrow("No spec found");

    expect(importSpecFromFile).not.toHaveBeenCalled();
  });

  it("still allows project-local specs when dev mode is enabled", async () => {
    (importSpecFromFile as Mock).mockClear();
    updateSettings({
      [SETTINGS.DEV_MODE]: true,
    });

    await loadFigSubcommand({
      name: "_shortcuts",
      type: SpecLocationSource.LOCAL,
      path: "/tmp/local-project/",
    });

    expect(importSpecFromFile).toHaveBeenLastCalledWith(
      "_shortcuts",
      "/tmp/local-project/.fig/autocomplete/build/",
      logger,
    );
  });

  it("loads custom global specs from the trusted user specs directory and overrides bundled specs", async () => {
    (importSpecFromFile as Mock).mockClear();
    (loadHelpers.userSpecExists as Mock).mockResolvedValue(true);
    (loadHelpers.bundledSpecExists as Mock).mockResolvedValue(true);
    (importSpecFromFile as Mock).mockResolvedValueOnce({
      default: { name: "custom-git" },
    });

    const result = await loadFigSubcommand({
      name: "git",
      type: SpecLocationSource.GLOBAL,
    });

    expect(result.name).toBe("custom-git");
    expect(importSpecFromFile).toHaveBeenCalledWith(
      "git",
      loadHelpers.USER_SPECS_DIR,
      logger,
    );
    expect(loadHelpers.importBundledSpec).not.toHaveBeenCalled();
  });

  it("falls back to bundled spec when a user custom spec fails to load or lacks a default export", async () => {
    (importSpecFromFile as Mock).mockClear();
    (loadHelpers.userSpecExists as Mock).mockResolvedValue(true);
    (loadHelpers.bundledSpecExists as Mock).mockResolvedValue(true);
    (importSpecFromFile as Mock).mockRejectedValueOnce(new Error("syntax err"));

    const result = await loadFigSubcommand({
      name: "git",
      type: SpecLocationSource.GLOBAL,
    });

    expect(result.name).toBe("loadFromBundle");
    expect(loadHelpers.importBundledSpec).toHaveBeenCalledWith("git");

    (loadHelpers.importBundledSpec as Mock).mockClear();
    (importSpecFromFile as Mock).mockResolvedValueOnce({ namedOnly: true });

    const fallback = await loadFigSubcommand({
      name: "git",
      type: SpecLocationSource.GLOBAL,
    });
    expect(fallback.name).toBe("loadFromBundle");
    expect(loadHelpers.importBundledSpec).toHaveBeenCalledWith("git");
  });

  it("supports diff-versioned user specs and flat overrides of bundled versioned specs", async () => {
    (importSpecFromFile as Mock).mockClear();
    (loadHelpers.userSpecExists as Mock).mockResolvedValue(true);
    (loadHelpers.isDiffVersionedSpec as Mock).mockResolvedValue(true);

    // Flat override (`pnpm.js`) when `pnpm/index.js` is absent
    (importSpecFromFile as Mock)
      .mockRejectedValueOnce(new Error("no index"))
      .mockResolvedValueOnce({ default: { name: "flat-pnpm" } });

    const flat = await loadFigSubcommand({
      name: "pnpm",
      type: SpecLocationSource.GLOBAL,
    });
    expect(flat.name).toBe("flat-pnpm");
    expect(importSpecFromFile).toHaveBeenNthCalledWith(
      1,
      "pnpm/index",
      loadHelpers.USER_SPECS_DIR,
      logger,
    );
    expect(importSpecFromFile).toHaveBeenNthCalledWith(
      2,
      "pnpm",
      loadHelpers.USER_SPECS_DIR,
      logger,
    );

    // Explicit version file lookup (`mycli/2.0.0`) must not reload flat `mycli`
    (importSpecFromFile as Mock).mockClear();
    (loadHelpers.isDiffVersionedSpec as Mock).mockResolvedValue(false);
    (importSpecFromFile as Mock).mockResolvedValueOnce({
      default: { name: "mycli-v2" },
    });

    const versioned = await loadFigSubcommand({
      name: "mycli",
      type: SpecLocationSource.GLOBAL,
      diffVersionedFile: "2.0.0",
    });
    expect(versioned.name).toBe("mycli-v2");
    expect(importSpecFromFile).toHaveBeenCalledTimes(1);
    expect(importSpecFromFile).toHaveBeenCalledWith(
      "mycli/2.0.0",
      loadHelpers.USER_SPECS_DIR,
      logger,
    );
  });

  it("loads home local specs only from the trusted user specs directory (no legacy ~/.fig fallback)", async () => {
    (importSpecFromFile as Mock).mockClear();
    (loadHelpers.userSpecExists as Mock).mockResolvedValue(true);
    (importSpecFromFile as Mock).mockResolvedValueOnce({
      default: { name: "user-shortcut" },
    });

    const result = await loadFigSubcommand({
      name: "+",
      type: SpecLocationSource.LOCAL,
      path: "~/",
    });

    expect(result.name).toBe("user-shortcut");
    expect(importSpecFromFile).toHaveBeenCalledTimes(1);
    expect(importSpecFromFile).toHaveBeenCalledWith(
      "+",
      loadHelpers.USER_SPECS_DIR,
      logger,
    );

    // Missing from USER_SPECS_DIR -> does not fall back to ~/.fig/autocomplete/build/
    (importSpecFromFile as Mock).mockClear();
    (loadHelpers.userSpecExists as Mock).mockResolvedValue(false);

    await expect(
      loadFigSubcommand({
        name: "+",
        type: SpecLocationSource.LOCAL,
        path: "~/",
      }),
    ).rejects.toThrow("No spec found");

    await expect(
      loadFigSubcommand({
        name: "unknown-global",
        type: SpecLocationSource.GLOBAL,
      }),
    ).rejects.toThrow("No spec found");

    expect(importSpecFromFile).not.toHaveBeenCalled();
  });

  it("rejects path traversal even when userSpecExists would match", async () => {
    (importSpecFromFile as Mock).mockClear();
    (loadHelpers.userSpecExists as Mock).mockResolvedValue(true);

    await expect(
      loadFigSubcommand({
        name: "../escape",
        type: SpecLocationSource.GLOBAL,
      }),
    ).rejects.toThrow("No spec found");

    expect(importSpecFromFile).not.toHaveBeenCalled();
  });
});

describe("loadSubcommandCached", () => {
  beforeEach(() => {
    resetCaches();
    (importSpecFromFile as Mock).mockClear();
    (loadHelpers.userSpecExists as Mock).mockResolvedValue(true);
  });

  it("loads a spec once and serves later requests from the cache", async () => {
    const context: Fig.ShellContext = {
      currentWorkingDirectory: "",
      currentProcess: "",
      sshPrefix: "",
      environmentVariables: {},
    };

    const first = await loadSubcommandCached(
      { name: "git", type: SpecLocationSource.LOCAL },
      context,
    );
    const second = await loadSubcommandCached(
      { name: "git", type: SpecLocationSource.LOCAL },
      context,
    );
    expect(second).toBe(first);
    expect(importSpecFromFile).toHaveBeenCalledTimes(1);

    await loadSubcommandCached(
      { name: "hg", type: SpecLocationSource.LOCAL },
      context,
    );
    expect(importSpecFromFile).toHaveBeenCalledTimes(2);
  });
});
