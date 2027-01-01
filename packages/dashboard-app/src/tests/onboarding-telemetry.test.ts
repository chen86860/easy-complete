import { afterEach, describe, expect, it, vi } from "vitest";
import { postOnboarding, stepOutcome } from "../utils/onboarding-telemetry";

describe("stepOutcome", () => {
  it("reports a failed install whatever the check says", () => {
    expect(stepOutcome("ready", true)).toBe("install_error");
    expect(stepOutcome("missing", true)).toBe("install_error");
  });

  it("maps the checked state", () => {
    expect(stepOutcome("ready", false)).toBe("ready");
    expect(stepOutcome("error", false)).toBe("check_error");
    expect(stepOutcome("missing", false)).toBe("pending");
  });
});

describe("postOnboarding", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends a prefixed JSON message over the IPC bridge", () => {
    const postMessage = vi.fn();
    vi.stubGlobal("window", { ipc: { postMessage } });
    postOnboarding({ type: "gate_shown", missing: ["accessibility"] });
    expect(postMessage).toHaveBeenCalledWith(
      '__ec_onboarding__{"type":"gate_shown","missing":["accessibility"]}',
    );
  });

  it("does nothing outside the app", () => {
    vi.stubGlobal("window", {});
    expect(() =>
      postOnboarding({ type: "consent", telemetry: true }),
    ).not.toThrow();
  });
});
