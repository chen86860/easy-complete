import { Shell } from "@easy-complete/api-bindings";
import type { Suggestion } from "@easy-complete/shared/internal";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InsertPrefixError } from "./errors";
import {
  createInsertionState,
  escapeInsertion,
  needsQuoting,
} from "./insertion";
import type { AutocompleteState } from "./types";

describe("escapeInsertion", () => {
  it("quotes names that hold a command separator or substitution", () => {
    expect(escapeInsertion("a;touch /tmp/x", false, true)).toBe(
      "'a;touch /tmp/x'",
    );
    expect(escapeInsertion("x`id`", false, true)).toBe("'x`id`'");
    expect(escapeInsertion("feature;sh", false)).toBe("'feature;sh'");
  });

  it("quotes a $ only in a file or folder name", () => {
    expect(escapeInsertion("price$5.txt", false, true)).toBe("'price$5.txt'");
    expect(escapeInsertion("cash$/", true)).toBe("'cash$'/");
    expect(escapeInsertion("$PATH", false, false)).toBe("$PATH");
  });

  it("leaves ordinary names and braces as they were", () => {
    expect(escapeInsertion("stash@{0}", false)).toBe("stash@{0}");
    expect(escapeInsertion("my file.txt", false, true)).toBe("my\\ file.txt");
    expect(escapeInsertion("it's", false, true)).toBe("'it'\"'\"'s'");
  });
});

describe("needsQuoting", () => {
  it("flags only what the shell would act on", () => {
    expect(needsQuoting("main", false)).toBe(false);
    expect(needsQuoting("a;b", false)).toBe(true);
    expect(needsQuoting("a$b", false)).toBe(false);
    expect(needsQuoting("a$b", true)).toBe(true);
  });
});

describe("insertCommonPrefix", () => {
  const insert = vi.spyOn(Shell, "insert");

  beforeEach(() => {
    insert.mockResolvedValue(undefined);
  });
  afterEach(() => {
    insert.mockReset();
  });

  /** A bare name is a folder. */
  const pressTab = (
    rows: (string | Suggestion)[],
    selected: string,
    searchTerm: string,
  ) => {
    const suggestions = rows.map(
      (row): Suggestion =>
        typeof row === "string" ? { name: row, type: "folder" } : row,
    );
    const state = {
      ...createInsertionState(
        () => {},
        () => state,
      ),
      suggestions,
      selectedIndex: suggestions.findIndex(({ name }) => name === selected),
      parserResult: { searchTerm, commandIndex: 0 },
      fuzzySearchEnabled: true,
      settings: {},
      figState: { buffer: `cd ${searchTerm}` },
      command: null,
      updateVisibilityPostInsert: () => {},
    } as unknown as AutocompleteState;
    state.insertCommonPrefix();
  };

  it("inserts the part of the prefix not typed yet", () => {
    pressTab(["pack-a/", "pack-b/"], "pack-a/", "p");
    expect(insert.mock.calls[0][0]).toBe("ack-");
  });

  it("does not retype the query only to change its case", () => {
    const names = ["demo/", "docs/", "Dev/", "Docker/"];
    for (const name of names) {
      expect(() => pressTab(names, name, "d")).toThrow(InsertPrefixError);
    }
    expect(insert).not.toHaveBeenCalled();
  });

  it("does not replace the query when a fuzzy match is selected", () => {
    const names = ["packages/", "proto/", "scripts/"];
    expect(() => pressTab(names, "scripts/", "p")).toThrow(InsertPrefixError);
    expect(insert).not.toHaveBeenCalled();
  });

  const option = (name: string): Suggestion => ({ name, type: "option" });

  it("inserts nothing for options below rows of another type", () => {
    const rows = ["build/", "docs/", option("--debug"), option("-f")];
    for (const name of ["--debug", "-f"]) {
      expect(() => pressTab(rows, name, "")).toThrow(InsertPrefixError);
    }
    expect(insert).not.toHaveBeenCalled();
  });

  it("completes the only folder above options", () => {
    pressTab(["src/", "../", option("-l")], "src/", "");
    expect(insert.mock.calls[0][0]).toBe("src/");
  });

  it("completes the only option once a dash is typed", () => {
    const fuzzy: Suggestion = { name: "setup-git", type: "subcommand" };
    pressTab([option("--help"), fuzzy], "--help", "-");
    expect(insert.mock.calls[0][0]).toBe("-help");
  });

  it("completes the row below ↪", () => {
    const run: Suggestion = { name: "..", type: "auto-execute" };
    pressTab([run, "../"], "../", "..");
    expect(insert.mock.calls[0][0]).toBe("/");
  });
});
