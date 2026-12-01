import { describe, expect, it, vi } from "vitest";
import { Cache } from "../cache";

describe("generator Cache", () => {
  it("clears in-flight state after rejection so later fetches can recover", async () => {
    const cache = new Cache();
    const failOnce = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce("ok");

    await expect(
      cache.entry("k", failOnce, { strategy: "max-age", ttl: 10_000 }),
    ).rejects.toThrow("boom");

    await expect(
      cache.entry("k", failOnce, { strategy: "max-age", ttl: 10_000 }),
    ).resolves.toBe("ok");
    expect(failOnce).toHaveBeenCalledTimes(2);
  });

  it("evicts oldest entries once capacity is exceeded", async () => {
    const cache = new Cache();
    for (let i = 0; i < 505; i += 1) {
      await cache.entry(`key-${i}`, async () => i, {
        strategy: "max-age",
        ttl: 60_000,
      });
    }
    expect(cache.currentValue("key-0", {})).toBeUndefined();
    expect(cache.currentValue("key-504", {})).toBe(504);
  });
});
