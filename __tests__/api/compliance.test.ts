import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET as getLogs } from "@/app/api/compliance/logs/route";
import { POST as exportLogs } from "@/app/api/compliance/export/route";
import { GET as getHolds, POST as createHold } from "@/app/api/compliance/holds/route";
import { GET as getRetention, POST as evaluateRetention } from "@/app/api/compliance/retention/route";
import * as authModule from "@/lib/compliance/auth";
import { prisma } from "@/lib/prisma";

describe("Compliance API Endpoints & Access Protection", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("should deny unauthenticated requests to compliance endpoints with 401", async () => {
    vi.spyOn(authModule, "requireOwnerAuth").mockResolvedValue({
      isOwner: false,
      user: null,
      errorResponse: new Response(JSON.stringify({ error: "Unauthorized: Authentication required" }), {
        status: 401,
      }) as any,
    });

    const req = new Request("http://localhost:3000/api/compliance/logs");
    const res = await getLogs(req);

    expect(res.status).toBe(401);
    const data = await res.json();
    expect(data.error).toContain("Unauthorized");
  });

  it("should deny non-owner roles (e.g. Manager, Receptionist) with 403 Forbidden", async () => {
    vi.spyOn(authModule, "requireOwnerAuth").mockResolvedValue({
      isOwner: false,
      user: null,
      errorResponse: new Response(
        JSON.stringify({ error: "Forbidden: Owner role required for compliance resources" }),
        { status: 403 }
      ) as any,
    });

    const req = new Request("http://localhost:3000/api/compliance/holds");
    const res = await getHolds(req);

    expect(res.status).toBe(403);
    const data = await res.json();
    expect(data.error).toContain("Forbidden");
  });

  it("should enforce mandatory justification reason (>= 5 chars) on exports", async () => {
    vi.spyOn(authModule, "requireOwnerAuth").mockResolvedValue({
      isOwner: true,
      user: {
        id: "owner-1",
        staff_id: "STF-001",
        name: "Kasun (Owner)",
        email: "owner@grandplaza.com",
        role: "Owner",
        department: "Management",
      },
      errorResponse: null,
    });

    // Request with missing / short reason
    const req = new Request("http://localhost:3000/api/compliance/export", {
      method: "POST",
      body: JSON.stringify({
        format: "csv",
        reason: "Hi", // Too short
      }),
    });

    const res = await exportLogs(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toContain("reason");
  });
});
