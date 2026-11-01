import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-auth/next", () => ({ getServerSession: vi.fn() }));
vi.mock("@/app/api/auth/[...nextauth]/route", () => ({ authOptions: {} }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    staff: { findUnique: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn() },
    complianceAccessAudit: { create: vi.fn() },
  },
  withDatabaseRetry: (operation: () => unknown) => operation(),
}));
vi.mock("@/lib/audit", () => ({ logAction: vi.fn() }));
vi.mock("bcryptjs", () => ({ default: { hash: vi.fn().mockResolvedValue("hashed-password") } }));

import { getServerSession } from "next-auth/next";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { requireOwnerAuth } from "@/lib/compliance/auth";
import { POST, GET } from "@/app/api/staff/route";
import { PATCH } from "@/app/api/staff/[id]/route";

function signIn(role: string) {
  vi.mocked(getServerSession).mockResolvedValue({ user: { role, staff_id: "actor" } });
}

const newAccount = {
  username: "second-admin", password: "long-password", role: "SystemAdmin",
  first_name: "System", last_name: "Administrator", department: "IT",
  contact_number: "1234567890", email: "second@example.com", salary: 0,
};
const createRequest = (role = "SystemAdmin") => new Request("http://localhost/api/staff", {
  method: "POST", body: JSON.stringify({ ...newAccount, role }),
});

describe("System Administrator authorization", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(bcrypt.hash).mockImplementation(async () => "hashed-password");
  });

  it("grants owner-level API access without changing the session role", async () => {
    signIn("SystemAdmin");
    const result = await requireRole(["Owner", "Manager"]);
    expect(result.error).toBeNull();
    expect(result.session?.user.role).toBe("SystemAdmin");
  });
  it("does not allow an Owner into a SystemAdmin-only API", async () => {
    signIn("Owner");
    expect((await requireRole(["SystemAdmin"])).error?.status).toBe(403);
  });
  it("rejects unauthenticated requests", async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    expect((await POST(createRequest())).status).toBe(401);
  });
  it.each(["Owner", "Manager", "Receptionist", "Cooker", "Cleaner"])("prevents %s from creating a System Administrator", async (role) => {
    signIn(role);
    expect((await POST(createRequest())).status).toBe(403);
    expect(prisma.staff.create).not.toHaveBeenCalled();
  });
  it("allows SystemAdmin to create another administrator", async () => {
    signIn("SystemAdmin");
    vi.mocked(prisma.staff.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.staff.create).mockResolvedValue({ staff_id: "new-admin" } as never);
    expect((await POST(createRequest())).status).toBe(200);
    expect(prisma.staff.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ role: "SystemAdmin", password_hash: "hashed-password" }) }));
  });
  it.each([["Owner", "Manager"], ["Manager", "Receptionist"]])("preserves %s's ability to create %s accounts", async (actorRole, targetRole) => {
    signIn(actorRole);
    vi.mocked(prisma.staff.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.staff.create).mockResolvedValue({ staff_id: "new-staff" } as never);
    expect((await POST(createRequest(targetRole))).status).toBe(200);
  });
  it("rejects unknown roles before writing", async () => {
    signIn("SystemAdmin");
    expect((await POST(createRequest("Unknown"))).status).toBe(400);
    expect(prisma.staff.create).not.toHaveBeenCalled();
  });
  it.each(["Owner", "Manager"])("prevents %s from suspending an administrator", async (role) => {
    signIn(role);
    vi.mocked(prisma.staff.findUnique).mockResolvedValue({ role: "SystemAdmin" } as never);
    const response = await PATCH(new Request("http://localhost/api/staff/admin", {
      method: "PATCH", body: JSON.stringify({ is_active: false }),
    }), { params: Promise.resolve({ id: "admin" }) });
    expect(response.status).toBe(403);
    expect(prisma.staff.update).not.toHaveBeenCalled();
  });
  it("prevents administrator self-deactivation", async () => {
    signIn("SystemAdmin");
    vi.mocked(prisma.staff.findUnique).mockResolvedValue({ role: "SystemAdmin" } as never);
    const response = await PATCH(new Request("http://localhost/api/staff/actor", {
      method: "PATCH", body: JSON.stringify({ is_active: false }),
    }), { params: Promise.resolve({ id: "actor" }) });
    expect(response.status).toBe(400);
    expect(prisma.staff.update).not.toHaveBeenCalled();
  });
  it("includes salary data for administrators", async () => {
    signIn("SystemAdmin");
    vi.mocked(prisma.staff.findMany).mockResolvedValue([]);
    expect((await GET()).status).toBe(200);
    expect(prisma.staff.findMany).toHaveBeenCalledWith(expect.objectContaining({ select: expect.objectContaining({ salary: true }) }));
  });
  it.each([true, false])("checks current administrator activation before compliance access (active=%s)", async (is_active) => {
    signIn("SystemAdmin");
    vi.mocked(prisma.staff.findFirst).mockResolvedValue({ role: "SystemAdmin", is_active, staff_id: "actor" } as never);
    const result = await requireOwnerAuth();
    expect(result.isOwner).toBe(is_active);
    if (!is_active) expect(result.errorResponse?.status).toBe(403);
  });
});
