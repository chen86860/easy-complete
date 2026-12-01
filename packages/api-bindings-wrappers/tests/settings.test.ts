import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  SETTINGS,
  getDefaultSetting,
  getDefaultWidth,
  getSetting,
  getSettings,
  isInDevMode,
  settingOrDefault,
  updateSettings,
} from "../src/settings.js";

describe("api-bindings-wrappers settings", () => {
  beforeEach(() => {
    updateSettings({});
  });

  it("falls back to DEFAULT_SETTINGS when unset and preserves falsy overrides", () => {
    expect(getDefaultSetting(SETTINGS.THEME)).toBe("github-dark");
    expect(getSetting(SETTINGS.THEME)).toBe("github-dark");
    expect(getSetting(SETTINGS.FUZZY_SEARCH)).toBe(true);

    updateSettings({
      [SETTINGS.THEME]: "light",
      [SETTINGS.FUZZY_SEARCH]: false,
      [SETTINGS.SCRIPT_TIMEOUT]: 0,
    });

    expect(getSetting(SETTINGS.THEME)).toBe("light");
    expect(getSetting(SETTINGS.FUZZY_SEARCH)).toBe(false);
    expect(getSetting(SETTINGS.SCRIPT_TIMEOUT)).toBe(0);
    expect(getSettings()).toEqual({
      [SETTINGS.THEME]: "light",
      [SETTINGS.FUZZY_SEARCH]: false,
      [SETTINGS.SCRIPT_TIMEOUT]: 0,
    });
  });

  it("widens default popup width only when history suggestions are shown", () => {
    expect(getDefaultWidth({ [SETTINGS.HISTORY_MODE]: "off" })).toBe(320);
    expect(getDefaultWidth({})).toBe(320);
    expect(getDefaultWidth({ [SETTINGS.HISTORY_MODE]: "show" })).toBe(370);
    expect(getDefaultWidth({ [SETTINGS.HISTORY_MODE]: "history_only" })).toBe(
      370,
    );
  });

  it("reads settingOrDefault against a supplied settings map", () => {
    expect(settingOrDefault({}, SETTINGS.HELP_FALLBACK)).toBe(
      DEFAULT_SETTINGS[SETTINGS.HELP_FALLBACK],
    );
    expect(
      settingOrDefault({ [SETTINGS.HELP_FALLBACK]: false }, SETTINGS.HELP_FALLBACK),
    ).toBe(false);
  });

  it("detects developer mode from either DEV_MODE or DEV_MODE_NPM", () => {
    expect(isInDevMode()).toBe(false);

    updateSettings({ [SETTINGS.DEV_MODE]: true });
    expect(isInDevMode()).toBe(true);

    updateSettings({ [SETTINGS.DEV_MODE]: false, [SETTINGS.DEV_MODE_NPM]: true });
    expect(isInDevMode()).toBe(true);
  });
});
