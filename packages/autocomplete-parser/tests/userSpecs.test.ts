import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import { flist } from "@easy-complete/api-bindings-wrappers";
import { resetCaches } from "../src/caches";
import {
  clearSpecIndex,
  USER_SPECS_DIR,
  userSpecExists,
} from "../src/loadHelpers";

vi.mock("@easy-complete/api-bindings-wrappers", async () => ({
  ...(await vi.importActual("@easy-complete/api-bindings-wrappers")),
  flist: vi.fn(),
}));

describe("userSpecExists", () => {
  beforeEach(() => {
    resetCaches();
    clearSpecIndex();
    (flist as Mock).mockReset();
  });

  it("matches .js files and subdirectories and caches the directory listing", async () => {
    (flist as Mock).mockResolvedValue(["mycli.js", "corp", "README.md"]);

    expect(await userSpecExists("mycli")).toBe(true);
    expect(await userSpecExists("corp")).toBe(true);
    expect(await userSpecExists("corp/sub")).toBe(true);
    expect(await userSpecExists("missing")).toBe(false);
    expect(await userSpecExists("")).toBe(false);

    expect(flist).toHaveBeenCalledTimes(1);
    expect(flist).toHaveBeenCalledWith(USER_SPECS_DIR);
  });

  it("returns false and caches empty set when the directory does not exist", async () => {
    (flist as Mock).mockRejectedValue(new Error("ENOENT"));

    expect(await userSpecExists("mycli")).toBe(false);
    expect(await userSpecExists("other")).toBe(false);
    expect(flist).toHaveBeenCalledTimes(1);
  });

  it("refreshes the listing after resetCaches or clearSpecIndex", async () => {
    (flist as Mock)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce(["added.js"])
      .mockResolvedValueOnce(["added.js", "second.js"]);

    expect(await userSpecExists("added")).toBe(false);
    resetCaches();
    expect(await userSpecExists("added")).toBe(true);
    clearSpecIndex();
    expect(await userSpecExists("second")).toBe(true);
    expect(flist).toHaveBeenCalledTimes(3);
  });
});
