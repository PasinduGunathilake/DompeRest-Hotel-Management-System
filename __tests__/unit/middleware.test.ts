import type { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { proxy } from "../../proxy";

vi.mock("better-auth/cookies", () => ({
  getCookieCache: vi.fn(),
}));

vi.mock("next/server", () => ({
  NextResponse: {
    next: vi.fn(() => "next"),
    redirect: vi.fn((url) => `redirect to ${url.toString()}`),
  },
}));

describe("Middleware Role Guards", () => {
  const runMiddleware = async (path: string, role: string | undefined) => {
    const { getCookieCache } = await import("better-auth/cookies");
    vi.mocked(getCookieCache).mockResolvedValue(
      role ? ({ user: { role } } as { user: { role: string } }) : null
    );

    const req = {
      nextUrl: { pathname: path },
      url: "http://localhost:3000" + path,
    } as NextRequest;
    return proxy(req);
  };

  describe("/inventory paths", () => {
    it("allows Owner", async () => {
      await expect(runMiddleware("/inventory", "Owner")).resolves.toBe("next");
    });
    it("allows Manager", async () => {
      await expect(runMiddleware("/inventory/restock", "Manager")).resolves.toBe("next");
    });
    it("allows Receptionist", async () => {
      await expect(runMiddleware("/inventory/view", "Receptionist")).resolves.toBe("next");
    });
    it("redirects Cooker to unassigned", async () => {
      await expect(runMiddleware("/inventory", "Cooker")).resolves.toContain(
        "redirect to http://localhost:3000/unassigned"
      );
    });
    it("redirects Cleaner to unassigned", async () => {
      await expect(runMiddleware("/inventory", "Cleaner")).resolves.toContain(
        "redirect to http://localhost:3000/unassigned"
      );
    });
  });

  describe("/kitchen paths", () => {
    it("allows Cooker", async () => {
      await expect(runMiddleware("/kitchen", "Cooker")).resolves.toBe("next");
    });
    it("redirects Receptionist to unassigned", async () => {
      await expect(runMiddleware("/kitchen", "Receptionist")).resolves.toContain(
        "redirect to http://localhost:3000/unassigned"
      );
    });
  });
});
