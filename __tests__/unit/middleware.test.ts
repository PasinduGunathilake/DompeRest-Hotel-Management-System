import { describe, expect, it, vi } from "vitest";
import { NextResponse } from "next/server";
// We will test the inner function of withAuth
// Since next-auth withAuth wraps our function, we need to extract our function or mock withAuth
import { withAuth } from "next-auth/middleware";
import middlewareConfig from "../../middleware";

vi.mock("next-auth/middleware", () => ({
  withAuth: vi.fn((fn) => fn)
}));

process.env.NEXTAUTH_URL = "http://localhost:3000";

// Mock NextResponse
vi.mock("next/server", () => {
  return {
    NextResponse: {
      next: vi.fn(() => "next"),
      redirect: vi.fn((url) => `redirect to ${url.toString()}`),
    },
  };
});

describe("Middleware Role Guards", () => {
  const runMiddleware = (path: string, role: string | undefined) => {
    const req = {
      nextauth: { token: role ? { role } : null },
      nextUrl: { pathname: path },
      url: "http://localhost:3000" + path,
    };
    // @ts-ignore
    return middlewareConfig(req);
  };

  describe("/inventory paths", () => {
    it("allows Owner", () => {
      expect(runMiddleware("/inventory", "Owner")).toBe("next");
    });
    it("allows Manager", () => {
      expect(runMiddleware("/inventory/restock", "Manager")).toBe("next");
    });
    it("allows Receptionist", () => {
      expect(runMiddleware("/inventory/view", "Receptionist")).toBe("next");
    });
    it("redirects Cooker to unassigned", () => {
      expect(runMiddleware("/inventory", "Cooker")).toContain("redirect to http://localhost:3000/unassigned");
    });
    it("redirects Cleaner to unassigned", () => {
      expect(runMiddleware("/inventory", "Cleaner")).toContain("redirect to http://localhost:3000/unassigned");
    });
  });

  describe("System Administrator access", () => {
    it.each(["/system-admin", "/compliance", "/staff", "/reports", "/inventory", "/kitchen", "/cleaner", "/receptionist", "/rooms"])("allows SystemAdmin to access %s", (path) => {
      expect(runMiddleware(path, "SystemAdmin")).toBe("next");
    });
    it.each(["Owner", "Manager", "Receptionist", "Cooker", "Cleaner", undefined])("rejects %s from the separate administration portal", (role) => {
      expect(runMiddleware("/system-admin", role)).toContain("/unassigned");
    });
    it("routes the System Administrator to their own dashboard", () => {
      expect(runMiddleware("/login", "SystemAdmin")).toContain("/system-admin");
    });
    it("keeps the Owner dashboard unchanged", () => {
      expect(runMiddleware("/login", "Owner")).toContain("/dashboard");
    });
  });

  describe("/kitchen paths", () => {
    it("allows Cooker", () => {
      expect(runMiddleware("/kitchen", "Cooker")).toBe("next");
    });
    it("redirects Receptionist to unassigned", () => {
      expect(runMiddleware("/kitchen", "Receptionist")).toContain("redirect to http://localhost:3000/unassigned");
    });
  });
});
