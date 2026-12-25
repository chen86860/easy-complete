import logger from "loglevel";
import { StoreApi } from "zustand";
import { Shell } from "@easy-complete/api-bindings";
import { Suggestion } from "@easy-complete/shared/internal";
import {
  makeArray,
  longestCommonPrefix,
  ensureTrailingSlash,
} from "@easy-complete/shared/utils";
import {
  settingOrDefault,
  SETTINGS,
} from "@easy-complete/api-bindings-wrappers";
import { NamedSetState, AutocompleteState, Visibility } from "./types";
import {
  isCompletedByTab,
  isMatchingType,
  getNameMatch,
  getQueryTermForSuggestion,
} from "../suggestions/helpers";
import { updateAutocompleteIndexFromUserInsert } from "../suggestions/sorting";
import { InsertPrefixError } from "./errors";

const sendTextToTerminal = (
  state: AutocompleteState,
  item: Suggestion,
  text: string,
  isFullCompletion: boolean,
  rootCommand: string,
) => {
  const {
    parserResult: { searchTerm },
    figState: { buffer },
  } = state;
  const queryTerm = getQueryTermForSuggestion(item, searchTerm);
  // See if we need to move the cursor
  let valToInsert = text;
  const cursorIdx = valToInsert.indexOf("{cursor}");
  let moveCursor = "";
  if (cursorIdx > -1) {
    valToInsert = valToInsert.replace(/{cursor}/, "");
    moveCursor = "\x1b[D".repeat(valToInsert.length - cursorIdx);
  }

  // Get the number of characters the user has already input so we can delete them
  let numCharsToDelete = 0;

  if (
    (item.type !== "auto-execute" && item.type !== "special") ||
    !isFullCompletion
  ) {
    // This assumes any search term that uses a space was done so by escaping
    // the space with a backslash.
    // A better solution is to map the search term to the actual user input string...
    numCharsToDelete = queryTerm.replace(/\s/g, "\\ ").length;
  }

  if (item.type === "shortcut" && searchTerm.startsWith("?")) {
    numCharsToDelete += 1;
  }

  if (rootCommand === "?") {
    numCharsToDelete += 2;
  }

  // Don't delete characters if we don't have to
  if (
    valToInsert.startsWith(queryTerm) &&
    numCharsToDelete >= queryTerm.length
  ) {
    numCharsToDelete -= queryTerm.length;
    valToInsert = valToInsert.slice(queryTerm.length);
  }

  const finalStringToInsert =
    "\b".repeat(numCharsToDelete) + valToInsert + moveCursor;

  logger.info(`inserting: ${finalStringToInsert}`);

  Shell.insert(
    finalStringToInsert,
    { insertionBuffer: buffer },
    state.figState.shellContext?.sessionId,
  );
};

const insertString = (
  state: AutocompleteState,
  item: Suggestion,
  text: string,
  isFullCompletion: boolean,
) => {
  const { command, updateVisibilityPostInsert, parserResult } = state;
  const { commandIndex } = parserResult;
  const rootCommand = command?.tokens[commandIndex]?.text || "";

  sendTextToTerminal(state, item, text, isFullCompletion, rootCommand);

  if (isFullCompletion) {
    const suggestionName = makeArray(item.name)[0] || "";
    updateAutocompleteIndexFromUserInsert(rootCommand, suggestionName);
  }

  logger.info("Inserted string, updating visibility");
  updateVisibilityPostInsert(item, isFullCompletion);
};

// `;` and the backquote end or run a command, so a name holding one (a file or
// a branch called `a;rm -rf ~`) must never be typed bare.
const SPECIAL_CHARS_NOT_SPACE = "\\?*'\"#|<>()[]!&;`".split("");

/**
 * `$` counts only in a file or folder's own name: other rows such as `$PATH`
 * are meant to expand, and braces stay bare so `stash@{0}` is typed as is.
 */
export const needsQuoting = (str: string, isFileOrFolder: boolean) =>
  SPECIAL_CHARS_NOT_SPACE.some((char) => str.includes(char)) ||
  (isFileOrFolder && str.includes("$"));

export const escapeInsertion = (
  str: string,
  isFolder: boolean,
  isFileOrFolder = isFolder,
) => {
  if (!needsQuoting(str, isFileOrFolder)) {
    return !str.includes(" ") ? str : `${str.replace(/\s/g, "\\ ")}`;
  }

  if (isFolder) {
    const folderName = str.endsWith("/") ? str.slice(0, -1) : str;
    return `'${folderName.replace(/'/g, "'\"'\"'")}'/`;
  }
  return `'${str.replace(/'/g, "'\"'\"'")}'`;
};

const getFullInsertion = (
  item: Suggestion,
  searchTerm: string,
  fuzzySearch: boolean,
  preferVerboseSuggestions: boolean,
): string => {
  const queryTerm = getQueryTermForSuggestion(item, searchTerm);

  const isFolder = item.type === "folder";
  const isFileOrFolder = item.type === "file" || isFolder;

  if (item.insertValue && !isFileOrFolder) {
    return item.insertValue;
  }

  const match = getNameMatch(
    item,
    queryTerm,
    fuzzySearch,
    preferVerboseSuggestions,
  );
  if (!match) return escapeInsertion("", isFolder, isFileOrFolder);
  return escapeInsertion(
    item.separatorToAdd ? `${match}${item.separatorToAdd}{cursor}` : match,
    isFolder,
    isFileOrFolder,
  );
};

const makeInsertTextForItem =
  (get: StoreApi<AutocompleteState>["getState"]) =>
  (item: Suggestion, execute = false) => {
    const state = get();
    const {
      parserResult: { searchTerm },
      fuzzySearchEnabled,
      settings,
    } = state;
    let text = getFullInsertion(
      item,
      searchTerm,
      fuzzySearchEnabled,
      settings[SETTINGS.PREFER_VERBOSE_SUGGESTIONS] as boolean,
    );

    if (execute && item.type !== "auto-execute") {
      text += "\n";
    }
    // Replace multiple newlines at the end of string with just one.
    text = text.replace(/\n+$/g, "\n");

    if (
      !text.endsWith("\n") &&
      item.shouldAddSpace &&
      settingOrDefault(settings, SETTINGS.INSERT_SPACE_AUTOMATICALLY)
    ) {
      text += " ";
    }

    return insertString(state, item, text, true);
  };

const makeInsertCommonPrefix =
  (get: StoreApi<AutocompleteState>["getState"]) => () => {
    const state = get();
    const {
      suggestions,
      selectedIndex,
      parserResult: { searchTerm },
      fuzzySearchEnabled,
      settings,
      insertTextForItem,
    } = state;
    const selectedItem = suggestions[selectedIndex];

    const queryTerm = getQueryTermForSuggestion(selectedItem, searchTerm);
    if (suggestions.length === 1) {
      return insertTextForItem(selectedItem);
    }
    if (!isCompletedByTab(selectedItem, suggestions, searchTerm)) {
      throw new InsertPrefixError("Selected item is only stepped past");
    }

    let { type: itemType } = selectedItem;

    if (itemType === "auto-execute") {
      itemType = selectedItem.originalType;
    }

    if (itemType && ["special", "auto-execute"].includes(itemType)) {
      throw new InsertPrefixError(
        `Cannot insert common prefix for type ${itemType}`,
      );
    }

    const typeFilterItem = {
      ...selectedItem,
      type: itemType,
      name:
        selectedItem.type === "auto-execute" &&
        selectedItem.originalType === "folder"
          ? makeArray(selectedItem.name ?? []).map(ensureTrailingSlash)
          : selectedItem.name,
    };

    const sameTypeSuggestionNames = suggestions
      .filter((suggestion) => isMatchingType(suggestion, typeFilterItem))
      .map((suggestion) =>
        (makeArray(suggestion.name || [])[0] ?? "").toLowerCase(),
      )
      .filter((name) => name.startsWith(queryTerm.toLowerCase()));

    if (sameTypeSuggestionNames.length === 1) {
      if (selectedItem.type === "auto-execute") {
        throw new InsertPrefixError(`Cannot auto-execute using common prefix`);
      }
      return insertTextForItem(selectedItem);
    }

    const uncasedSharedPrefix = longestCommonPrefix(sameTypeSuggestionNames);
    const selectedName = makeArray(selectedItem.name || [])[0] ?? "";
    // A fuzzy match need not start with the typed text. The prefix is cut from
    // the selected name, so inserting it would replace what was typed.
    if (!selectedName.toLowerCase().startsWith(queryTerm.toLowerCase())) {
      throw new InsertPrefixError("Selected item does not extend the query");
    }
    const sharedPrefix = selectedName.slice(0, uncasedSharedPrefix.length);
    // Compared without case: retyping "d" as "D" adds nothing, re-sorts the
    // list, and flips back on the next lowercase item.
    if (
      !sharedPrefix ||
      sharedPrefix.toLowerCase() === queryTerm.toLowerCase()
    ) {
      throw new InsertPrefixError("No remaining prefix to insert");
    }
    // A prefix is typed bare, so one whose untyped part needs quoting is not
    // inserted in part; the caller falls back to its other action.
    if (
      needsQuoting(
        sharedPrefix.slice(queryTerm.length),
        itemType === "file" || itemType === "folder",
      )
    ) {
      throw new InsertPrefixError("Common prefix needs quoting");
    }
    const text = sharedPrefix.replace(/\s/g, "\\ ");
    if (
      text ===
      getFullInsertion(
        selectedItem,
        searchTerm,
        fuzzySearchEnabled,
        settings[SETTINGS.PREFER_VERBOSE_SUGGESTIONS] as boolean,
      )
    ) {
      if (selectedItem.type === "auto-execute") {
        throw new InsertPrefixError(`Cannot auto-execute using common prefix`);
      }
      return insertTextForItem(selectedItem);
    }
    return insertString(state, selectedItem, text, false);
  };

export const createInsertionState = (
  setNamed: NamedSetState<AutocompleteState>,
  get: StoreApi<AutocompleteState>["getState"],
) => ({
  insertCommonPrefix: makeInsertCommonPrefix(get),
  insertTextForItem: makeInsertTextForItem(get),
  updateVisibilityPostInsert: (
    suggestion: Suggestion,
    isFullCompletion: boolean,
  ) => {
    if (isFullCompletion) {
      setNamed("updateVisibilityPostInsert", {
        visibleState: Visibility.HIDDEN_BY_INSERTION,
        lastInsertedSuggestion: suggestion,
        justInserted: true,
      });
    } else {
      setNamed("updateVisibilityPostInsert", { justInserted: true });
    }
  },
});
