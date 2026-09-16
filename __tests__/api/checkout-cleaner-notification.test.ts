import { describe, it, expect, vi, beforeEach } from "vitest";
import { processCheckoutTransaction } from "@/lib/checkout-service";
import { POST } from "@/app/api/bookings/[id]/checkout/route";
import { prisma } from "@/lib/prisma";
import * as notificationsModule from "@/lib/notifications";
import * as nextAuth from "next-auth/next";

// Mock next-auth
vi.mock("next-auth/next", () => ({
  getServerSession: vi.fn(),
}));

// Mock invoice generation and audit logging
vi.mock("@/lib/invoice-service", () => ({
  generateInvoicePDF: vi.fn().mockReturnValue("JVBERi0xLjQK..."),
}));

vi.mock("@/lib/audit", () => ({
  logAction: vi.fn().mockResolvedValue(true),
}));

describe("Checkout Flow: Auto Cleaner Assignment & Notification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("processCheckoutTransaction()", () => {
    it("updates room to Dirty, creates cleaning task, and assigns cleaner with least active tasks", async () => {
      const mockBooking = {
        booking_id: "book-101",
        status: "Checked_In",
        room_id: "room-204",
        guest: { name: "Alice Smith", phone: "+94771234567" },
        room: { room_id: "room-204", room_number: "204", room_type: "Deluxe" },
        food_orders: [],
      };

      const mockCleaners = [
        { staff_id: "cleaner-1", first_name: "John", role: "Cleaner" },
        { staff_id: "cleaner-2", first_name: "Jane", role: "Cleaner" },
      ];

      // Mock prisma queries
      vi.spyOn(prisma.booking, "findUnique").mockResolvedValue(mockBooking as any);
      vi.spyOn(prisma.payment, "findMany").mockResolvedValue([]);

      const mockBillCreate = vi.fn().mockResolvedValue({ bill_id: "bill-001", total_amount: 300 });
      const mockPaymentCreate = vi.fn().mockResolvedValue({ payment_id: "pay-001", amount: 300 });
      const mockBookingUpdate = vi.fn().mockResolvedValue({ ...mockBooking, status: "Checked_Out" });
      const mockRoomUpdate = vi.fn().mockResolvedValue({ room_id: "room-204", status: "Dirty" });
      const mockStaffFindMany = vi.fn().mockResolvedValue(mockCleaners);

      // cleaner-1 has 3 active tasks, cleaner-2 has 1 active task -> cleaner-2 should be chosen
      const mockCleaningTaskCount = vi.fn().mockImplementation(({ where }) => {
        if (where.assigned_to === "cleaner-1") return Promise.resolve(3);
        if (where.assigned_to === "cleaner-2") return Promise.resolve(1);
        return Promise.resolve(0);
      });

      const mockCleaningTaskCreate = vi.fn().mockImplementation(({ data }) =>
        Promise.resolve({ task_id: "task-001", ...data })
      );

      vi.spyOn(prisma, "$transaction").mockImplementation(async (callback: any) => {
        const tx = {
          bill: { create: mockBillCreate },
          payment: { create: mockPaymentCreate },
          booking: { update: mockBookingUpdate },
          room: { update: mockRoomUpdate },
          staff: { findMany: mockStaffFindMany },
          cleaningTask: {
            count: mockCleaningTaskCount,
            create: mockCleaningTaskCreate,
          },
        };
        return callback(tx);
      });

      const result = await processCheckoutTransaction({
        bookingId: "book-101",
        roomCharges: 300,
        foodCharges: 0,
        otherCharges: 0,
        discount: 0,
        grandTotal: 300,
        paymentMethod: "cash" as any,
        staffId: "receptionist-1",
      });

      // 1. Check room status set to Dirty
      expect(mockRoomUpdate).toHaveBeenCalledWith({
        where: { room_id: "room-204" },
        data: { status: "Dirty" },
      });

      // 2. Check booking status marked Checked_Out
      expect(mockBookingUpdate).toHaveBeenCalledWith({
        where: { booking_id: "book-101" },
        data: { status: "Checked_Out" },
      });

      // 3. Verify cleaner with fewer tasks (cleaner-2) is assigned
      expect(result.checkoutResult.assignedCleanerId).toBe("cleaner-2");
      expect(mockCleaningTaskCreate).toHaveBeenCalledWith({
        data: {
          room_id: "room-204",
          assigned_to: "cleaner-2",
          status: "assigned",
          priority: 1,
          notes: "Automated task created on checkout. Auto-assigned to cleaner.",
        },
      });
    });

    it("creates pending cleaning task when no cleaners exist in system", async () => {
      const mockBooking = {
        booking_id: "book-102",
        status: "Checked_In",
        room_id: "room-205",
        guest: { name: "Bob", phone: "+94770000000" },
        room: { room_id: "room-205", room_number: "205", room_type: "Standard" },
        food_orders: [],
      };

      vi.spyOn(prisma.booking, "findUnique").mockResolvedValue(mockBooking as any);
      vi.spyOn(prisma.payment, "findMany").mockResolvedValue([]);

      const mockCleaningTaskCreate = vi.fn().mockImplementation(({ data }) =>
        Promise.resolve({ task_id: "task-002", ...data })
      );

      vi.spyOn(prisma, "$transaction").mockImplementation(async (callback: any) => {
        const tx = {
          bill: { create: vi.fn().mockResolvedValue({ bill_id: "bill-002" }) },
          payment: { create: vi.fn().mockResolvedValue({ payment_id: "pay-002" }) },
          booking: { update: vi.fn() },
          room: { update: vi.fn() },
          staff: { findMany: vi.fn().mockResolvedValue([]) }, // No cleaners
          cleaningTask: {
            count: vi.fn(),
            create: mockCleaningTaskCreate,
          },
        };
        return callback(tx);
      });

      const result = await processCheckoutTransaction({
        bookingId: "book-102",
        roomCharges: 200,
        foodCharges: 0,
        otherCharges: 0,
        discount: 0,
        grandTotal: 200,
        paymentMethod: "cash" as any,
        staffId: "receptionist-1",
      });

      expect(result.checkoutResult.assignedCleanerId).toBeNull();
      expect(mockCleaningTaskCreate).toHaveBeenCalledWith({
        data: {
          room_id: "room-205",
          assigned_to: null,
          status: "pending",
          priority: 1,
          notes: "Automated task created on checkout. Awaiting cleaner assignment.",
        },
      });
    });
  });

  describe("POST /api/bookings/[id]/checkout Endpoint Notification", () => {
    it("automatically creates a notification for the assigned cleaner upon client checkout", async () => {
      // Mock user session
      vi.mocked(nextAuth.getServerSession).mockResolvedValue({
        user: { staff_id: "staff-10", role: "Receptionist", username: "receptionist1" },
      } as any);

      const mockNotificationSpy = vi.spyOn(notificationsModule, "createNotification").mockResolvedValue({} as any);

      // Mock database checkout transaction behavior
      const mockBooking = {
        booking_id: "booking-999",
        status: "Checked_In",
        room_id: "room-301",
        guest: { name: "David Miller", phone: "+94779876543" },
        room: { room_id: "room-301", room_number: "301", room_type: "Suite" },
        food_orders: [],
      };

      vi.spyOn(prisma.booking, "findUnique").mockResolvedValue(mockBooking as any);
      vi.spyOn(prisma.payment, "findMany").mockResolvedValue([]);
      vi.spyOn(prisma, "$transaction").mockImplementation(async (callback: any) => {
        const tx = {
          bill: { create: vi.fn().mockResolvedValue({ bill_id: "bill-999" }) },
          payment: { create: vi.fn().mockResolvedValue({ payment_id: "pay-999" }) },
          booking: { update: vi.fn() },
          room: { update: vi.fn() },
          staff: { findMany: vi.fn().mockResolvedValue([{ staff_id: "cleaner-sarah", role: "Cleaner" }]) },
          cleaningTask: {
            count: vi.fn().mockResolvedValue(0),
            create: vi.fn().mockResolvedValue({ task_id: "task-999" }),
          },
        };
        return callback(tx);
      });

      const request = new Request("http://localhost:3000/api/bookings/booking-999/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          room_charges: "500",
          food_charges: "50",
          other_charges: "0",
          discount: "0",
          grand_total: "550",
          payment_method: "card",
        }),
      });

      const response = await POST(request, { params: Promise.resolve({ id: "booking-999" }) });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);

      // Verify that notification was dispatched automatically to the cleaner
      expect(mockNotificationSpy).toHaveBeenCalledTimes(1);
      expect(mockNotificationSpy).toHaveBeenCalledWith({
        recipientId: "cleaner-sarah",
        type: "CLEANING_ASSIGNED",
        title: "New Cleaning Task",
        message: "You have been assigned to clean Room 301.",
        link: "/cleaner",
      });
    });
  });
});
