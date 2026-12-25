import { type Keybindings, Shell } from "@easy-complete/api-bindings";
import {
  SETTINGS,
  type SettingsMap,
  updateSettings,
} from "@easy-complete/api-bindings-wrappers";
import { initialParserState } from "@easy-complete/autocomplete-parser";
import type { Arg, Suggestion } from "@easy-complete/shared/internal";
import { SuggestionFlag } from "@easy-complete/shared/utils";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AutocompleteAction } from "../actions";
import { useAutocompleteStore } from "../state";
import { Visibility } from "../state/types";
import { useAutocompleteKeypressCallback } from "./keypress";

type Callback = Parameters<typeof Keybindings.pressed>[0];

const noop = () => {};
const insert = vi.spyOn(Shell, "insert");
let root: Root;
let callback: Callback;

function Harness() {
  callback = useAutocompleteKeypressCallback(noop, noop, noop);
  return null;
}

const args = (...names: string[]) =>
  names.map((name): Suggestion => ({ name, type: "arg" }));

/** What the store computes its list from. */
const parsed = (suggestions: Suggestion[]) => ({
  ...initialParserState,
  currentArg: { suggestions } as Arg,
  suggestionFlags: SuggestionFlag.Args,
});

const setup = (
  suggestions: Suggestion[],
  visibleState: Visibility,
  settings: SettingsMap = {},
) => {
  updateSettings(settings);
  useAutocompleteStore.setState({
    suggestions,
    parserResult: parsed(suggestions),
    selectedIndex: 0,
    visibleState,
  });
  root = createRoot(document.createElement("div"));
  act(() => root.render(createElement(Harness)));
};

/** Sends what the desktop app does: the key code for Tab, none for other keys. */
const press = (action: AutocompleteAction, key?: "tab") => {
  const keypress = key === "tab" ? { appleKeyCode: 48 } : undefined;
  act(() => {
    callback({ action, keypress } as Parameters<Callback>[0]);
  });
  return useAutocompleteStore.getState();
};

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  insert.mockReset();
  insert.mockResolvedValue(undefined);
});

afterEach(() => {
  act(() => root.unmount());
  updateSettings({});
  vi.unstubAllGlobals();
});

describe("stepping through the list", () => {
  const steps = (action: AutocompleteAction, key?: "tab") =>
    [1, 2, 3].map(() => press(action, key).selectedIndex);

  it.each([
    AutocompleteAction.INSERT_COMMON_PREFIX_OR_NAVIGATE_DOWN,
    AutocompleteAction.NAVIGATE_DOWN,
  ])("returns to the first item after the last on Tab (%s)", (action) => {
    setup(args("add", "build", "clean"), Visibility.VISIBLE);
    expect(steps(action, "tab")).toEqual([1, 2, 0]);
  });

  it("stops at the last item on the down arrow", () => {
    setup(args("add", "build", "clean"), Visibility.VISIBLE);
    expect(steps(AutocompleteAction.NAVIGATE_DOWN)).toEqual([1, 2, 2]);
  });

  const login: Suggestion = { name: "login", type: "subcommand" };
  const status: Suggestion = { name: "status", type: "subcommand" };
  const help: Suggestion = { name: "--help", type: "option" };

  it.each([
    ["below", [login, status, help]],
    ["above", [help, login, status]],
  ])("Tab steps past the only option %s other rows", (_position, rows) => {
    setup(rows, Visibility.VISIBLE);
    expect(
      steps(AutocompleteAction.INSERT_COMMON_PREFIX_OR_NAVIGATE_DOWN, "tab"),
    ).toEqual([1, 2, 0]);
    expect(insert).not.toHaveBeenCalled();
  });
});

describe("Show Only After Tab", () => {
  const settings = { [SETTINGS.ONLY_SHOW_ON_TAB]: true };

  it("completes a single match on Tab", () => {
    setup(args("commit"), Visibility.HIDDEN_UNTIL_SHOWN, settings);
    press(AutocompleteAction.SHOW_AUTOCOMPLETE, "tab");
    expect(insert.mock.calls[0][0]).toBe("commit");
  });

  it("opens the list on Tab when there are several matches", () => {
    setup(args("commit", "config"), Visibility.HIDDEN_UNTIL_SHOWN, settings);
    const state = press(AutocompleteAction.SHOW_AUTOCOMPLETE, "tab");
    expect(state.visibleState).toBe(Visibility.VISIBLE);
    expect(insert).not.toHaveBeenCalled();
  });

  it("does not insert a single match from before the line changed", () => {
    // Hidden this way, after deleting a word for one, the list stops updating.
    setup(args("clone"), Visibility.HIDDEN_UNTIL_KEYPRESS, settings);
    act(() =>
      useAutocompleteStore.setState({
        parserResult: parsed(args("stash", "status")),
      }),
    );
    const state = press(AutocompleteAction.SHOW_AUTOCOMPLETE, "tab");
    expect(insert).not.toHaveBeenCalled();
    expect(state.suggestions.map(({ name }) => name)).toEqual([
      "stash",
      "status",
    ]);
  });
});
