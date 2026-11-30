import { describe, expect, it } from "vitest";
import { settingValuesEqual } from "../utils/setting-values-equal";

describe("settingValuesEqual", () => {
  it("compares primitives", () => {
    expect(settingValuesEqual(true, true)).toBe(true);
    expect(settingValuesEqual(true, false)).toBe(false);
    expect(settingValuesEqual("dracula", "dracula")).toBe(true);
    expect(settingValuesEqual(200, 200)).toBe(true);
    expect(settingValuesEqual(200, 300)).toBe(false);
  });

  it("compares array settings by value instead of reference", () => {
    expect(settingValuesEqual(["git", "docker"], ["git", "docker"])).toBe(true);
    expect(settingValuesEqual(["git", "docker"], ["git"])).toBe(false);
    expect(settingValuesEqual(["git", "docker"], ["docker", "git"])).toBe(
      false,
    );
    expect(settingValuesEqual([], [])).toBe(true);
  });

  it("compares nested plain objects by value", () => {
    expect(settingValuesEqual({ a: 1, b: ["x"] }, { b: ["x"], a: 1 })).toBe(
      true,
    );
    expect(settingValuesEqual({ a: 1 }, { a: 2 })).toBe(false);
    expect(settingValuesEqual({ a: 1 }, null)).toBe(false);
    expect(settingValuesEqual(["a"], { 0: "a" })).toBe(false);
  });
});
