import { WindowPosition, Settings } from "@easy-complete/api-bindings";
import {
  getDefaultSetting,
  SETTINGS,
  settingOrDefault,
} from "@easy-complete/api-bindings-wrappers";
import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
  MutableRefObject,
} from "react";

import logger from "loglevel";
import { Suggestion as SuggestionT } from "@easy-complete/shared/internal";
import { getCWDForFilesAndFolders } from "@easy-complete/shared/utils";
import type { RowComponentProps } from "react-window";
import * as jsxRuntime from "react/jsx-runtime";
import { getMaxHeight, getMaxWidth, POPOUT_WIDTH } from "./window";
import { useParseArgumentsEffect } from "./parser/hooks";
import { ensureHistoryLoaded } from "./history";
import "./index.css";
import AutoSizedList, { AutoSizedHandleRef } from "./components/AutoSizedList";

import {
  useFigKeypress,
  useFigAutocomplete,
  useFigSettings,
  useFigClearCache,
} from "./fig/hooks";

import { getCommonSuggestionPrefix } from "./suggestions/helpers";

import { useAutocompleteStore } from "./state";
import { Visibility } from "./state/types";
import {
  useAutocompleteKeypressCallback,
  setInterceptKeystrokes,
  Direction,
} from "./hooks/keypress";
import {
  useShake,
  useDynamicResizeObserver,
  useSystemTheme,
} from "./hooks/helpers";
import { useReportFirstSuggestions, useReportMounted } from "./hooks/lifecycle";

import Suggestion from "./components/Suggestion";
import Description, { DescriptionPosition } from "./components/Description";
import { setFontFamily, setFontSize, setTheme } from "./fig/themes";
import LoadingIcon from "./components/LoadingIcon";

// biome-ignore lint/suspicious/noTsIgnore: these globals are not declared on Window
// @ts-ignore
window.jsxRuntime = jsxRuntime;
window.React = React;

const getIconPath = (cwd: string): string => {
  const { home } = fig.constants ?? {};
  const path = home && cwd.startsWith("~") ? home + cwd.slice(1) : cwd;
  return path.startsWith("//") ? path.slice(1) : path;
};

type SuggestionRowProps = {
  suggestions: SuggestionT[];
  commonPrefix: string;
  onClick: (item: SuggestionT) => void;
  selectedIndex: number;
  searchTerm: string;
  fuzzySearchEnabled: boolean;
  iconPath: string;
  iconSize: number;
};

const SuggestionRow = ({
  index,
  style,
  ariaAttributes,
  suggestions,
  commonPrefix,
  onClick,
  selectedIndex,
  searchTerm,
  fuzzySearchEnabled,
  iconPath,
  iconSize,
}: RowComponentProps<SuggestionRowProps>) => {
  const suggestion = suggestions[index];
  if (!suggestion) {
    return null;
  }
  return (
    <Suggestion
      style={style}
      ariaAttributes={ariaAttributes}
      suggestion={suggestion}
      commonPrefix={commonPrefix}
      onClick={onClick}
      isActive={selectedIndex === index}
      searchTerm={searchTerm}
      fuzzySearchEnabled={fuzzySearchEnabled}
      iconPath={iconPath}
      iconSize={iconSize}
    />
  );
};

function App() {
  const {
    generatorStates,
    suggestions,
    selectedIndex,
    visibleState,
    figState: { buffer, cwd, shellContext },
    parserResult: { searchTerm, currentArg },
    settings,
    setSettings,
    insertTextForItem,

    fuzzySearchEnabled,
    setUserFuzzySearchEnabled,
    setFigState,
    historySourcesLoaded,
  } = useAutocompleteStore();

  const [systemTheme] = useSystemTheme();
  const [isShaking, shake] = useShake();
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [windowState, setWindowState] = useState({
    isDescriptionSeparate: false,
    isAboveCursor: true,
    descriptionPosition: "unknown" as DescriptionPosition,
  });
  const {
    [SETTINGS.THEME]: theme,
    [SETTINGS.FUZZY_SEARCH]: userFuzzySearch,
    [SETTINGS.FONT_FAMILY]: fontFamily,
    [SETTINGS.FONT_SIZE]: settingsFontSize,
    [SETTINGS.WIDTH]: settingsWidth,
    [SETTINGS.HEIGHT]: settingsHeight,
    [SETTINGS.ALWAYS_SHOW_DESCRIPTION]: alwaysShowDescription,
    [SETTINGS.DEV_MODE_NPM]: devMode,
  } = settings;

  const [size, setSize] = useState({
    fontSize: settingsFontSize as number | undefined,
    maxHeight: getMaxHeight(),
    suggestionWidth: getMaxWidth(),
    // 20 is the default height of a suggestion row. Font size is undefined unless set by user
    // in settings. If not set, row height should default to 20px.
    itemSize: 20,
  });

  useEffect(() => {
    setSize((oldSize) => ({
      ...oldSize,
      maxHeight: getMaxHeight(),
      suggestionWidth: getMaxWidth(),
    }));
  }, [settingsHeight, settingsWidth]);

  // useEffect(() => {
  //   loadPrivateSpecs(authClient).catch(captureError);
  // }, []);

  const isLoading = isLoadingSuggestions;

  useReportMounted();
  useReportFirstSuggestions(suggestions.length > 0);

  useEffect(() => {
    // Default font-size is 12.8px (0.8em) and default row size is 20px = 12.8 * 1.5625
    // Row height should scale accordingly with font-size
    console.log("settingsFontSize", settingsFontSize);

    const fontSize =
      typeof settingsFontSize === "number" && settingsFontSize > 0
        ? settingsFontSize
        : 12.8;

    setSize((oldSize) => ({
      ...oldSize,
      fontSize,
      itemSize: fontSize * 1.5625,
    }));
  }, [settingsFontSize]);

  // Info passed down to suggestions to render icons and underline.
  const iconPath = useMemo(
    () => getIconPath(getCWDForFilesAndFolders(cwd, searchTerm)),
    [cwd, searchTerm],
  );

  const commonPrefix = useMemo(
    () => getCommonSuggestionPrefix(selectedIndex, suggestions),
    [selectedIndex, suggestions],
  );

  useEffect(() => {
    setWindowState((state) => ({
      isAboveCursor: alwaysShowDescription ? state.isAboveCursor : false,
      isDescriptionSeparate: alwaysShowDescription as boolean,
      descriptionPosition: "unknown",
    }));
  }, [alwaysShowDescription]);

  // Effect hooks into fig autocomplete events, parser, async generator results, and keypresses.
  const toggleDescriptionPopout = useCallback(() => {
    setWindowState((state) => ({
      // if we are bringing the description back to the suggestion list, set isAboveCursor to false.
      isAboveCursor: state.isDescriptionSeparate ? false : state.isAboveCursor,
      isDescriptionSeparate: !state.isDescriptionSeparate,
      descriptionPosition: "unknown",
    }));
  }, []);

  const changeSize = useCallback((direction: Direction): void => {
    // --font-size is read from the stylesheet as " 12.8px". We just want the number
    const currentFontSize = window
      .getComputedStyle(document.documentElement)
      .getPropertyValue("--font-size")
      .slice(0, -2)
      .trim();
    // Increase or decrease current size by 10%
    const change = (val: number) =>
      direction === Direction.INCREASE ? val * 1.1 : val / 1.1;

    setSize((oldSize) => ({
      fontSize: change(oldSize.fontSize ?? Number(currentFontSize)),
      itemSize: change(oldSize.itemSize),
      maxHeight: change(oldSize.maxHeight),
      suggestionWidth: change(oldSize.suggestionWidth),
    }));
  }, []);

  const keypressCallback = useAutocompleteKeypressCallback(
    toggleDescriptionPopout,
    shake,
    changeSize,
  );

  useEffect(() => {
    window.globalCWD = "";
    window.globalTerminalSessionId = "";
    window.globalSSHString = "";
  }, []);

  useFigAutocomplete(setFigState);
  useParseArgumentsEffect(setIsLoadingSuggestions);
  useFigSettings(setSettings);
  useFigKeypress(keypressCallback);
  useFigClearCache();

  // Full-history suggestions need history up front. With them off, spec
  // `history` templates load it on first use instead.
  const historyMode = settingOrDefault<string>(settings, SETTINGS.HISTORY_MODE);
  useEffect(() => {
    if (historyMode !== "off") {
      ensureHistoryLoaded(historySourcesLoaded);
    }
  }, [historyMode, historySourcesLoaded]);

  useEffect(() => {
    let isMostRecentEffect = true;
    if (generatorStates.some(({ loading }) => loading)) {
      setTimeout(() => {
        if (isMostRecentEffect) {
          setIsLoadingSuggestions(true);
        }
      }, 200);
    } else {
      setIsLoadingSuggestions(false);
    }
    return () => {
      isMostRecentEffect = false;
    };
  }, [generatorStates]);

  // Make sure fig dimensions align with our desired dimensions.
  const isHidden = visibleState !== Visibility.VISIBLE;
  const interceptKeystrokes = Boolean(!isHidden && suggestions.length > 0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: dependency list narrowed on purpose
  useEffect(() => {
    logger.info("Setting intercept keystrokes", {
      suggestions,
      interceptKeystrokes,
    });
    setInterceptKeystrokes(
      interceptKeystrokes,
      suggestions.length > 0,
      shellContext?.sessionId,
    );
  }, [interceptKeystrokes, suggestions.length]);
  useEffect(() => {
    setTheme(systemTheme, theme as string);
  }, [theme, systemTheme]);
  useEffect(() => {
    setFontSize(size.fontSize);
  }, [size.fontSize]);
  useEffect(() => {
    setUserFuzzySearchEnabled(
      Boolean(userFuzzySearch ?? getDefaultSetting(SETTINGS.FUZZY_SEARCH)),
    );
  }, [setUserFuzzySearchEnabled, userFuzzySearch]);
  useEffect(() => {
    setFontFamily(fontFamily as string);
  }, [fontFamily]);
  // Scroll when selectedIndex changes.
  const listRef = useRef<AutoSizedHandleRef>(
    null,
  ) as MutableRefObject<AutoSizedHandleRef>;

  const scrollToItemCallback = useCallback(() => {
    logger.info("Scrolling to", { selectedIndex });
    listRef.current?.scrollToItem(selectedIndex);
  }, [selectedIndex, windowState.descriptionPosition]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: dependency list narrowed on purpose
  useEffect(() => {
    let isMostRecentEffect = true;

    if (
      windowState.isDescriptionSeparate ||
      Boolean(suggestions[selectedIndex]?.previewComponent)
    ) {
      WindowPosition.isValidFrame({
        height: size.maxHeight,
        width: size.suggestionWidth + POPOUT_WIDTH,
        anchorX: 0,
      })
        .then(({ isAbove, isClipped }) => {
          if (isMostRecentEffect) {
            setWindowState((state) =>
              state.isDescriptionSeparate ||
              Boolean(suggestions[selectedIndex]?.previewComponent)
                ? {
                    ...state,
                    descriptionPosition: isClipped ? "left" : "right",
                    isAboveCursor: isAbove ?? false,
                    previewPosition: isClipped ? "left" : "right",
                  }
                : state,
            );
          }
        })
        .catch((err) => {
          logger.error("Error checking window position", { err });
        });
    }

    return () => {
      isMostRecentEffect = false;
    };
  }, [
    size.suggestionWidth,
    size.maxHeight,
    buffer,
    windowState.isDescriptionSeparate,
    suggestions[selectedIndex]?.previewComponent,
  ]);

  const hasSpecialArgDescription =
    suggestions.length === 0 &&
    Boolean(currentArg?.name || currentArg?.description);

  // The last size ResizeObserver actually measured, so the frame can be resent when
  // only the anchor changes.
  const measuredSize = useRef<{ height: number; width: number } | null>(null);

  const setFrame: (size: { height: number; width: number }) => void =
    // biome-ignore lint/correctness/useExhaustiveDependencies: dependency list narrowed on purpose
    useCallback(
      ({ height, width }) => {
        const onLeft =
          !hasSpecialArgDescription &&
          windowState.descriptionPosition === "left";

        const frame = {
          height,
          width,
          anchorX: onLeft ? -POPOUT_WIDTH : 0,
          offsetFromBaseline: -3,
        };
        logger.debug("Setting window position", { frame });
        WindowPosition.setFrame(frame)
          .then(({ isClipped, isAbove }) => {
            setWindowState((state) =>
              state.isDescriptionSeparate ||
              devMode ||
              Boolean(suggestions[selectedIndex]?.previewComponent)
                ? {
                    ...state,
                    descriptionPosition: isClipped ? "left" : "right",
                    isAboveCursor: isAbove ?? false,
                    previewPosition: isClipped ? "left" : "right",
                  }
                : state,
            );
          })
          .catch((err) => {
            logger.debug("Unable to set window position", { err });
          });
      },
      [
        windowState.descriptionPosition,
        hasSpecialArgDescription,
        suggestions[selectedIndex]?.previewComponent,
      ],
    );

  const onResize: (size: { height?: number; width?: number }) => void =
    useCallback(
      ({ height, width }) => {
        // Keep the last measured native window size while the overlay is hidden or
        // before ResizeObserver has produced a real measurement. Shrinking the
        // transparent WKWebView to 1x1 and expanding it again on every visibility
        // transition causes WebKit to retain large numbers of graphics surfaces.
        if (isHidden || !height || !width) {
          return;
        }

        measuredSize.current = { height, width };
        setFrame({ height, width });
      },
      [isHidden, setFrame],
    );

  // `anchorX` depends on where the description sits, which can flip while the
  // rendered size stays identical — ResizeObserver would never fire for that, so
  // resend the frame from the last measurement instead.
  useEffect(() => {
    const size = measuredSize.current;
    if (isHidden || !size) {
      return;
    }
    setFrame(size);
  }, [isHidden, setFrame]);

  const { ref: autocompleteWindowRef } = useDynamicResizeObserver({ onResize });

  const rowProps = useMemo<SuggestionRowProps>(
    () => ({
      suggestions,
      commonPrefix: commonPrefix || "",
      onClick: insertTextForItem,
      selectedIndex,
      searchTerm,
      fuzzySearchEnabled,
      iconPath,
      iconSize: size.itemSize * 0.75,
    }),
    [
      suggestions,
      commonPrefix,
      insertTextForItem,
      selectedIndex,
      searchTerm,
      fuzzySearchEnabled,
      iconPath,
      size.itemSize,
    ],
  );

  if (isHidden) {
    return <div ref={autocompleteWindowRef} id="autocompleteWindow" />;
  }

  const hasSuggestions = suggestions.length > 0;

  const descriptionPosition =
    hasSuggestions && windowState.isDescriptionSeparate
      ? windowState.descriptionPosition
      : "unknown";

  const description = (
    <Description
      currentArg={currentArg}
      hasSuggestions={hasSuggestions}
      selectedItem={suggestions[selectedIndex]}
      shouldShowHint={!isLoading && !alwaysShowDescription}
      position={descriptionPosition}
      height={size.itemSize}
    />
  );

  const hasBottomDescription =
    descriptionPosition === "unknown" && description !== null;
  const listClasses = [
    "rounded-sm",
    isShaking && "shake",
    hasBottomDescription && "rounded-b-none",
  ];

  const devModeWarning: React.ReactNode = devMode ? (
    <div
      style={{
        width: size.suggestionWidth - 20,
      }}
      className="m-1 space-y-1.5 rounded-sm bg-amber-500 px-2.5 py-2 text-black"
    >
      <div className="text-base font-bold">Developer mode enabled!</div>
      <div className="text-sm">
        Loading specs from disk. Disable with either
      </div>
      <div className="ml-2 flex flex-col gap-1 text-xs">
        <div>
          •{" "}
          <code className="rounded-xs bg-zinc-700 p-0.5 text-zinc-200">
            Ctrl + C
          </code>{" "}
          in the dev mode process
        </div>
        <div>
          {"• "}
          <button
            type="button"
            className="text-xs underline"
            onClick={() => {
              Settings.set("autocomplete.developerModeNPM", false);
            }}
          >
            Click to disable
          </button>
        </div>
      </div>
    </div>
  ) : null;

  let contents: React.ReactNode;

  if (isLoading) {
    contents = <LoadingIcon />;
  } else {
    contents = (
      <>
        {windowState.isAboveCursor && devModeWarning}
        <div className="flex flex-row gap-1.5 p-1">
          {descriptionPosition === "left" && description}
          <div
            className="bg-main-bg relative flex flex-none flex-col items-stretch overflow-hidden rounded-sm shadow-[0px_0px_3px_0px_rgb(85,85,85)]"
            style={
              hasSuggestions
                ? {
                    width: size.suggestionWidth,
                    height: "100%",
                    alignSelf: windowState.isAboveCursor
                      ? "flex-end"
                      : "flex-start",
                    maxHeight: size.maxHeight,
                  }
                : {}
            }
          >
            <AutoSizedList
              className={listClasses.filter((x) => !!x).join(" ")}
              onResize={scrollToItemCallback}
              ref={listRef}
              rowHeight={size.itemSize}
              width="100%"
              rowCount={Math.round(suggestions.length)}
              rowComponent={SuggestionRow}
              rowProps={rowProps}
            />
            <div className="scrollbar-none flex flex-shrink-0 flex-row">
              {descriptionPosition === "unknown" && description}
              {isLoading && (
                <LoadingIcon
                  className={
                    hasSuggestions
                      ? "left-[2px] *:top-[calc(50%-5px)]"
                      : "left-[2px] *:top-[calc(50%-3px)]"
                  }
                />
              )}
            </div>
          </div>
          {descriptionPosition === "right" && description}
        </div>
        {!windowState.isAboveCursor && devModeWarning}
      </>
    );
  }

  return (
    <div
      ref={autocompleteWindowRef}
      id="autocompleteWindow"
      className="relative flex flex-col overflow-hidden"
    >
      {contents}
    </div>
  );
}

export default App;
