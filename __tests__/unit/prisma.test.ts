import { describe, expect, it, vi } from "vitest";
import { withDatabaseRetry } from "@/lib/prisma";

describe("withDatabaseRetry", () => {
  it("retries transient Prisma connection errors and returns the eventual result", async () => {
    const operation = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(Object.assign(new Error("connection reset by peer"), { code: "P1017" }))
      .mockResolvedValue("ok");

    await expect(withDatabaseRetry(operation, { delayMs: 0 })).resolves.toBe("ok");
    expect(operation).toHaveBeenCalledTimes(2);
  });

  it("does not retry non-transient errors", async () => {
    const error = new Error("invalid query");
    const operation = vi.fn<() => Promise<string>>().mockRejectedValue(error);

    await expect(withDatabaseRetry(operation, { delayMs: 0 })).rejects.toBe(error);
    expect(operation).toHaveBeenCalledTimes(1);
  });
});
