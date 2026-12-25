import { useCallback } from "react";
import logger from "loglevel";
import { Keybindings, Shell } from "@easy-complete/api-bindings";
import { SETTINGS, getSetting } from "@easy-complete/api-bindings-wrappers";
import { ACTIONS, AutocompleteAction } from "../actions";
import { useAutocompleteStore } from "../state";
import { Visibility } from "../state/types";

export const setInterceptKeystrokes = (
  intercept: boolean,
  globalIntercept?: boolean,
  currentTerminalSessionId?: string,
) =>
  Keybindings.setInterceptKeystrokes(
    ACTIONS,
    intercept,
    globalIntercept,
    currentTerminalSessionId,
  );

enum KeyCode {
  TAB = 48,
}

export enum Direction {
  INCREASE = "increase",
  DECREASE = "decrease",
}

export const useAutocompleteKeypressCallback = (
  toggleDescriptionPopout: () => void,
  shake: () => void,
  changeSize: (direction: Direction) => void,
): Parameters<typeof Keybindings.pressed>[0] => {
  const {
    suggestions,
    visibleState,
    selectedIndex,

    setUserFuzzySearchEnabled,
    settings,

    insertTextForItem,
    insertCommonPrefix,
    scroll: scrollToIndex,
    setVisibleState,

    figState,
    setFigState,
  } = useAutocompleteStore();

  const selectedItem = suggestions[selectedIndex];
  const scrollWrapAround = settings[SETTINGS.SCROLL_WRAP_AROUND];

  const navigate = useCallback(
    (delta: number, { hideOnNegative = false, wrap = false } = {}) => {
      let newIndex = selectedIndex + delta;
      let newVisibleState = visibleState;
      if ((wrap || scrollWrapAround) && suggestions.length > 0) {
        newIndex = (newIndex + suggestions.length) % suggestions.length;
      } else if (newIndex === -1 && hideOnNegative) {
        newVisibleState = Visibility.HIDDEN_UNTIL_KEYPRESS;
      }
      scrollToIndex(newIndex, newVisibleState);
    },
    [
      selectedIndex,
      visibleState,
      suggestions.length,
      scrollWrapAround,
      scrollToIndex,
    ],
  );

  return useCallback(
    (notification) => {
      const { action, keypress, context: shellContext } = notification;
      logger.debug("Handling keypress", { notification, keypress, action });
      const isTab = keypress?.appleKeyCode === KeyCode.TAB;

      setFigState((prev) => ({ ...prev, shellContext }));

      if (
        getSetting<boolean>(SETTINGS.ONLY_SHOW_ON_TAB) &&
        isTab &&
        visibleState !== Visibility.VISIBLE
      ) {
        // Showing recomputes the list, which can be out of date while hidden.
        setVisibleState(Visibility.VISIBLE);
        const { suggestions: current } = useAutocompleteStore.getState();
        if (current.length === 1) insertTextForItem(current[0]);
        return undefined;
      }
      if (!selectedItem) {
        return undefined;
      }
      switch (action) {
        case AutocompleteAction.NAVIGATE_UP:
          navigate(-1, { hideOnNegative: true });
          break;
        case AutocompleteAction.NAVIGATE_DOWN:
          navigate(1, { wrap: isTab });
          break;
        case AutocompleteAction.INSERT_SELECTED:
          insertTextForItem(selectedItem);
          break;
        case AutocompleteAction.INSERT_COMMON_PREFIX:
          try {
            insertCommonPrefix();
          } catch (_err) {
            shake();
          }
          break;
        case AutocompleteAction.INSERT_COMMON_PREFIX_OR_NAVIGATE_DOWN:
          try {
            insertCommonPrefix();
          } catch (_err) {
            navigate(1, { wrap: true });
          }
          break;
        case AutocompleteAction.INSERT_COMMON_PREFIX_OR_INSERT_SELECTED:
          try {
            insertCommonPrefix();
          } catch (_err) {
            insertTextForItem(selectedItem);
          }
          break;
        case AutocompleteAction.INSERT_SELECTED_AND_EXECUTE:
          insertTextForItem(selectedItem, true);
          break;
        case AutocompleteAction.EXECUTE:
          Shell.insert("\n", undefined, figState.shellContext?.sessionId);
          break;
        case AutocompleteAction.HIDE_AUTOCOMPLETE:
          setVisibleState(Visibility.HIDDEN_UNTIL_SHOWN);
          break;
        case AutocompleteAction.SHOW_AUTOCOMPLETE:
          setVisibleState(Visibility.VISIBLE);
          break;
        case AutocompleteAction.TOGGLE_AUTOCOMPLETE:
          setVisibleState(
            visibleState === Visibility.VISIBLE
              ? Visibility.HIDDEN_UNTIL_SHOWN
              : Visibility.VISIBLE,
          );
          break;
        case AutocompleteAction.TOGGLE_DESCRIPTION:
          if (!getSetting<boolean>(SETTINGS.ALWAYS_SHOW_DESCRIPTION)) {
            toggleDescriptionPopout();
          }
          break;
        case AutocompleteAction.TOGGLE_FUZZY_SEARCH:
          setUserFuzzySearchEnabled((enabled) => !enabled);
          break;
        case AutocompleteAction.INCREASE_SIZE:
          changeSize(Direction.INCREASE);
          break;
        case AutocompleteAction.DECREASE_SIZE:
          changeSize(Direction.DECREASE);
          break;
        case AutocompleteAction.SELECT_SUGGESTION_1:
        case AutocompleteAction.SELECT_SUGGESTION_2:
        case AutocompleteAction.SELECT_SUGGESTION_3:
        case AutocompleteAction.SELECT_SUGGESTION_4:
        case AutocompleteAction.SELECT_SUGGESTION_5:
        case AutocompleteAction.SELECT_SUGGESTION_6:
        case AutocompleteAction.SELECT_SUGGESTION_7:
        case AutocompleteAction.SELECT_SUGGESTION_8:
        case AutocompleteAction.SELECT_SUGGESTION_9:
        case AutocompleteAction.SELECT_SUGGESTION_10: {
          const suggestionIndex =
            parseInt(action.replace("selectSuggestion", ""), 10) - 1;
          if (
            suggestionIndex >= 0 &&
            suggestionIndex <= suggestions.length - 1 &&
            suggestionIndex <= 9
          ) {
            scrollToIndex(suggestionIndex, Visibility.VISIBLE);
          }
          break;
        }
        default:
          logger.error("Unrecognized action");
          break;
      }
      return undefined;
    },
    [
      navigate,
      insertCommonPrefix,
      insertTextForItem,
      selectedItem,
      suggestions,
      scrollToIndex,
      shake,
      setUserFuzzySearchEnabled,
      toggleDescriptionPopout,
      visibleState,
      setVisibleState,
      changeSize,
      figState,
      setFigState,
    ],
  );
};
