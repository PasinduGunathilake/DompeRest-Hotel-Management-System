import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET as getMessages, POST as postMessage } from "@/app/api/messages/route";
import * as nextAuth from "next-auth/next";
import { prisma } from "@/lib/prisma";
import * as auditModule from "@/lib/audit";
import * as notificationModule from "@/lib/notifications";

describe("Staff Messages API (/api/messages)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const mockSession = {
    user: {
      id: "usr-001",
      staff_id: "STF-REC-01",
      name: "Kasun Perera",
      role: "Receptionist",
      department: "Front Office",
    },
  };

  describe("Authentication Guard", () => {
    it("should return 401 Unauthorized for GET if not authenticated", async () => {
      vi.spyOn(nextAuth, "getServerSession").mockResolvedValue(null);

      const req = new Request("http://localhost:3000/api/messages");
      const res = await getMessages(req);

      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.error).toBe("Unauthorized");
    });

    it("should return 401 Unauthorized for POST if not authenticated", async () => {
      vi.spyOn(nextAuth, "getServerSession").mockResolvedValue(null);

      const req = new Request("http://localhost:3000/api/messages", {
        method: "POST",
        body: JSON.stringify({ content: "Test message" }),
      });
      const res = await postMessage(req);

      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.error).toBe("Unauthorized");
    });
  });

  describe("GET /api/messages", () => {
    it("should retrieve messages and active staff directory for authenticated user", async () => {
      vi.spyOn(nextAuth, "getServerSession").mockResolvedValue(mockSession as any);

      const mockMessages = [
        {
          message_id: "msg-1",
          sender_id: "STF-MGR-01",
          recipient_id: null,
          department: "ALL",
          content: "Welcome team to morning shift!",
          is_urgent: false,
          created_at: new Date(),
          sender: {
            staff_id: "STF-MGR-01",
            first_name: "Nimal",
            last_name: "Silva",
            role: "Manager",
            department: "Management",
          },
          recipient: null,
        },
      ];

      const mockStaffList = [
        {
          staff_id: "STF-REC-01",
          first_name: "Kasun",
          last_name: "Perera",
          role: "Receptionist",
          department: "Front Office",
        },
        {
          staff_id: "STF-COOK-01",
          first_name: "Sunil",
          last_name: "Fernando",
          role: "Cooker",
          department: "Kitchen",
        },
      ];

      vi.spyOn(prisma.staffMessage, "findMany").mockResolvedValue(mockMessages as any);
      vi.spyOn(prisma.staff, "findMany").mockResolvedValue(mockStaffList as any);

      const req = new Request("http://localhost:3000/api/messages");
      const res = await getMessages(req);

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.messages).toHaveLength(1);
      expect(data.messages[0].content).toBe("Welcome team to morning shift!");
      expect(data.staffList).toHaveLength(2);
    });

    it("should filter messages by urgent flag when ?urgent=true is supplied", async () => {
      vi.spyOn(nextAuth, "getServerSession").mockResolvedValue(mockSession as any);

      const findManySpy = vi.spyOn(prisma.staffMessage, "findMany").mockResolvedValue([] as any);
      vi.spyOn(prisma.staff, "findMany").mockResolvedValue([] as any);

      const req = new Request("http://localhost:3000/api/messages?urgent=true");
      const res = await getMessages(req);

      expect(res.status).toBe(200);
      expect(findManySpy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            is_urgent: true,
          }),
        })
      );
    });

    it("should enforce 24-hour auto-expiration filter on message retrieval", async () => {
      vi.spyOn(nextAuth, "getServerSession").mockResolvedValue(mockSession as any);

      const findManySpy = vi.spyOn(prisma.staffMessage, "findMany").mockResolvedValue([] as any);
      const deleteManySpy = vi.spyOn(prisma.staffMessage, "deleteMany").mockResolvedValue({ count: 0 } as any);
      vi.spyOn(prisma.staff, "findMany").mockResolvedValue([] as any);

      const req = new Request("http://localhost:3000/api/messages");
      const res = await getMessages(req);

      expect(res.status).toBe(200);
      expect(findManySpy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            created_at: expect.objectContaining({
              gte: expect.any(Date),
            }),
          }),
        })
      );
      expect(deleteManySpy).toHaveBeenCalled();
    });
  });

  describe("POST /api/messages", () => {
    it("should return 400 Bad Request if message content is empty", async () => {
      vi.spyOn(nextAuth, "getServerSession").mockResolvedValue(mockSession as any);

      const req = new Request("http://localhost:3000/api/messages", {
        method: "POST",
        body: JSON.stringify({ content: "   ", department: "KITCHEN" }),
      });
      const res = await postMessage(req);

      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toBe("Message content cannot be empty");
    });

    it("should successfully create and return a departmental staff message", async () => {
      vi.spyOn(nextAuth, "getServerSession").mockResolvedValue(mockSession as any);
      vi.spyOn(auditModule, "logAction").mockResolvedValue(undefined as any);
      vi.spyOn(notificationModule, "createNotification").mockResolvedValue(undefined as any);

      const mockCreatedMsg = {
        message_id: "msg-101",
        sender_id: "STF-REC-01",
        recipient_id: null,
        department: "KITCHEN",
        content: "Room 102 ordered 2 orange juices",
        is_urgent: false,
        created_at: new Date(),
        sender: {
          staff_id: "STF-REC-01",
          first_name: "Kasun",
          last_name: "Perera",
          role: "Receptionist",
          department: "Front Office",
        },
        recipient: null,
      };

      vi.spyOn(prisma.staffMessage, "create").mockResolvedValue(mockCreatedMsg as any);

      const req = new Request("http://localhost:3000/api/messages", {
        method: "POST",
        body: JSON.stringify({
          content: "Room 102 ordered 2 orange juices",
          department: "KITCHEN",
          is_urgent: false,
        }),
      });
      const res = await postMessage(req);

      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.message_id).toBe("msg-101");
      expect(data.department).toBe("KITCHEN");
      expect(data.content).toBe("Room 102 ordered 2 orange juices");
    });

    it("should trigger a high-priority system notification when is_urgent is true", async () => {
      vi.spyOn(nextAuth, "getServerSession").mockResolvedValue(mockSession as any);
      vi.spyOn(auditModule, "logAction").mockResolvedValue(undefined as any);
      const notifSpy = vi.spyOn(notificationModule, "createNotification").mockResolvedValue(undefined as any);

      const mockUrgentMsg = {
        message_id: "msg-urgent-01",
        sender_id: "STF-REC-01",
        recipient_id: null,
        department: "HOUSEKEEPING",
        content: "Room 204 guest checked in early, needs priority cleaning!",
        is_urgent: true,
        created_at: new Date(),
        sender: {
          staff_id: "STF-REC-01",
          first_name: "Kasun",
          last_name: "Perera",
          role: "Receptionist",
          department: "Front Office",
        },
        recipient: null,
      };

      vi.spyOn(prisma.staffMessage, "create").mockResolvedValue(mockUrgentMsg as any);

      const req = new Request("http://localhost:3000/api/messages", {
        method: "POST",
        body: JSON.stringify({
          content: "Room 204 guest checked in early, needs priority cleaning!",
          department: "HOUSEKEEPING",
          is_urgent: true,
        }),
      });
      const res = await postMessage(req);

      expect(res.status).toBe(201);
      expect(notifSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "URGENT_STAFF_MESSAGE",
          roleTarget: "Cleaner",
        })
      );
    });
  });
});
