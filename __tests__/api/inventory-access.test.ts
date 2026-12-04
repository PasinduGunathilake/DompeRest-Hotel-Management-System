import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/app/api/auth/[...nextauth]/route", () => ({ authOptions: {} }));
vi.mock("next-auth/next", () => ({ getServerSession: vi.fn() }));

import { GET as getInventory, POST as postInventory } from "@/app/api/inventory/route";
import { GET as getSuppliers, POST as postSuppliers } from "@/app/api/inventory/suppliers/route";
import * as nextAuth from "next-auth/next";
import { prisma } from "@/lib/prisma";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    inventory: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    supplier: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

vi.mock("@/lib/audit", () => ({
  logAction: vi.fn().mockResolvedValue(true),
}));

vi.mock("@/lib/notifications", () => ({
  createNotification: vi.fn().mockResolvedValue(true),
}));

describe("Inventory API Role Permissions (/api/inventory & /api/inventory/suppliers)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  function setSessionRole(role: string | null) {
    if (!role) {
      vi.spyOn(nextAuth, "getServerSession").mockResolvedValue(null);
    } else {
      vi.spyOn(nextAuth, "getServerSession").mockResolvedValue({
        user: {
          staff_id: "staff-123",
          role,
          name: "Test User",
        },
      } as any);
    }
  }

  describe("GET /api/inventory", () => {
    it("rejects unauthenticated requests with 401", async () => {
      setSessionRole(null);
      const res = await getInventory();
      expect(res.status).toBe(401);
    });

    it.each(["Cleaner", "Cooker"])("rejects %s with 403 Forbidden", async (role) => {
      setSessionRole(role);
      const res = await getInventory();
      expect(res.status).toBe(403);
    });

    it.each(["Owner", "Manager", "Receptionist", "SystemAdmin"])(
      "allows %s to fetch inventory items",
      async (role) => {
        setSessionRole(role);
        vi.mocked(prisma.inventory.findMany).mockResolvedValue([
          {
            item_id: "item-1",
            name: "Bath Towels",
            stock_qty: 50,
            reorder_level: 10,
            supplier_id: "sup-1",
            supplier: { supplier_id: "sup-1", name: "Linen Co", contact: "123456" },
          } as any,
        ]);

        const res = await getInventory();
        expect(res.status).toBe(200);
        const data = await res.json();
        expect(data).toHaveLength(1);
        expect(data[0].name).toBe("Bath Towels");
      }
    );
  });

  describe("GET /api/inventory/suppliers", () => {
    it("allows Receptionist to fetch suppliers list", async () => {
      setSessionRole("Receptionist");
      vi.mocked(prisma.supplier.findMany).mockResolvedValue([
        {
          supplier_id: "sup-1",
          name: "Linen Co",
          contact: "123456",
          _count: { inventory: 1 },
        } as any,
      ]);

      const res = await getSuppliers();
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data).toHaveLength(1);
      expect(data[0].name).toBe("Linen Co");
    });

    it("rejects unauthenticated requests with 401", async () => {
      setSessionRole(null);
      const res = await getSuppliers();
      expect(res.status).toBe(401);
    });

    it.each(["Cleaner", "Cooker"])("rejects %s with 403", async (role) => {
      setSessionRole(role);
      const res = await getSuppliers();
      expect(res.status).toBe(403);
    });
  });

  describe("POST /api/inventory", () => {
    it("allows Receptionist to restock items", async () => {
      setSessionRole("Receptionist");
      vi.mocked(prisma.inventory.findUnique).mockResolvedValue({
        item_id: "item-1",
        name: "Bath Towels",
        stock_qty: 20,
        reorder_level: 10,
        supplier_id: "sup-1",
      } as any);

      vi.mocked(prisma.inventory.update).mockResolvedValue({
        item_id: "item-1",
        name: "Bath Towels",
        stock_qty: 30,
        reorder_level: 10,
        supplier_id: "sup-1",
      } as any);

      const req = new Request("http://localhost:3000/api/inventory", {
        method: "POST",
        body: JSON.stringify({
          action: "restock",
          item_id: "item-1",
          quantityToAdd: 10,
        }),
      });

      const res = await postInventory(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.stock_qty).toBe(30);
    });
  });
});
