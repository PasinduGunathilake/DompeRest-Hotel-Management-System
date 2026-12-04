import { describe, it, expect } from "vitest";
import {
  validateData,
  loginSchema,
  guestDirectorySchema,
  receptionistGuestSchema,
  quickGuestSchema,
  roomSchema,
  roomRateSchema,
  createStaffSchema,
  recordAttendanceSchema,
  clockOutEditSchema,
  createInventoryItemSchema,
  stockAdjustSchema,
  createSupplierSchema,
  menuItemSchema,
  noticeSchema,
  staffMessageSchema,
  newBookingSchema,
  roomTransferSchema,
  foodOrderFormSchema,
  billingCheckoutSchema,
  complianceExportSchema,
  legalHoldSchema,
  releaseHoldSchema,
} from "@/lib/validations";

describe("Form Validation Schemas", () => {
  describe("Auth & Login Validation", () => {
    it("validates correct login credentials", () => {
      const res = validateData(loginSchema, {
        username: "admin_user",
        password: "secretpassword",
      });
      expect(res.success).toBe(true);
    });

    it("fails on short or missing username/password", () => {
      const res = validateData(loginSchema, {
        username: "ab",
        password: "12",
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.errors.username).toBeDefined();
        expect(res.errors.password).toBeDefined();
      }
    });
  });

  describe("Guest Directory Validation", () => {
    it("validates valid guest directory details", () => {
      const res = validateData(guestDirectorySchema, {
        firstName: "Jane",
        lastName: "Doe",
        phone: "+1 555 123 4567",
        email: "jane.doe@example.com",
        idType: "Passport",
        idNumber: "N12345678",
      });
      expect(res.success).toBe(true);
    });

    it("rejects invalid email and invalid phone", () => {
      const res = validateData(guestDirectorySchema, {
        firstName: "J",
        lastName: "",
        phone: "invalid-phone",
        email: "not-an-email",
        idType: "",
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.errors.firstName).toBeDefined();
        expect(res.errors.lastName).toBeDefined();
        expect(res.errors.phone).toBeDefined();
        expect(res.errors.email).toBeDefined();
        expect(res.errors.idType).toBeDefined();
      }
    });

    it("validates receptionist guest and quick guest schemas", () => {
      const quick = validateData(quickGuestSchema, {
        name: "John Smith",
        phone: "0771234567",
      });
      expect(quick.success).toBe(true);

      const invalidQuick = validateData(quickGuestSchema, {
        name: " ",
        phone: "abc",
      });
      expect(invalidQuick.success).toBe(false);
    });
  });

  describe("Room & Room Rates Validation", () => {
    it("validates valid room details", () => {
      const res = validateData(roomSchema, {
        room_number: "204B",
        room_type: "Deluxe",
        floor: "2",
        amenities: ["WiFi", "AC"],
      });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.floor).toBe(2);
      }
    });

    it("rejects negative floor and empty room number", () => {
      const res = validateData(roomSchema, {
        room_number: "",
        room_type: "Standard",
        floor: -1,
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.errors.room_number).toBeDefined();
        expect(res.errors.floor).toBeDefined();
      }
    });

    it("validates room rate with valid date range", () => {
      const res = validateData(roomRateSchema, {
        room_type: "Standard",
        rate_name: "Summer Promo",
        price: "120.50",
        start_date: "2026-06-01",
        end_date: "2026-08-31",
      });
      expect(res.success).toBe(true);
    });

    it("rejects room rate when end date is earlier than start date", () => {
      const res = validateData(roomRateSchema, {
        room_type: "Standard",
        rate_name: "Invalid Dates",
        price: 100,
        start_date: "2026-08-01",
        end_date: "2026-07-01",
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.errors.end_date).toBeDefined();
      }
    });
  });

  describe("Staff Management Validation", () => {
    it("validates staff creation data", () => {
      const res = validateData(createStaffSchema, {
        username: "reception_01",
        password: "secure_pass_123",
        role: "Receptionist",
        first_name: "Alice",
        last_name: "Wong",
        department: "Front Office",
        contact_number: "+94 77 123 4567",
        email: "alice@hotel.com",
        salary: "55000",
      });
      expect(res.success).toBe(true);
    });

    it("rejects staff with short password and invalid username symbols", () => {
      const res = validateData(createStaffSchema, {
        username: "user with spaces",
        password: "123",
        role: "Receptionist",
        first_name: "A",
        last_name: "",
        department: "",
        contact_number: "wrong",
        email: "bad-email",
        salary: -500,
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.errors.username).toBeDefined();
        expect(res.errors.password).toBeDefined();
        expect(res.errors.contact_number).toBeDefined();
        expect(res.errors.email).toBeDefined();
        expect(res.errors.salary).toBeDefined();
      }
    });
  });

  describe("Attendance Validation", () => {
    it("validates present attendance with clock-in and clock-out", () => {
      const res = validateData(recordAttendanceSchema, {
        staff_id: "staff-uuid-1",
        date: "2026-11-16",
        status: "present",
        clock_in: "08:30",
        clock_out: "17:00",
      });
      expect(res.success).toBe(true);
    });

    it("rejects clock_out earlier than clock_in", () => {
      const res = validateData(recordAttendanceSchema, {
        staff_id: "staff-uuid-1",
        date: "2026-11-16",
        status: "present",
        clock_in: "17:00",
        clock_out: "08:30",
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.errors.clock_out).toBeDefined();
      }
    });

    it("allows absent without clock in/out", () => {
      const res = validateData(recordAttendanceSchema, {
        staff_id: "staff-uuid-1",
        date: "2026-11-16",
        status: "absent",
      });
      expect(res.success).toBe(true);
    });

    it("validates clock out inline edit", () => {
      const valid = validateData(clockOutEditSchema, { clock_out: "18:45" });
      expect(valid.success).toBe(true);
      const invalid = validateData(clockOutEditSchema, { clock_out: "99:99" });
      expect(invalid.success).toBe(false);
    });
  });

  describe("Inventory & Menu Validation", () => {
    it("validates inventory item creation and stock adjustments", () => {
      const item = validateData(createInventoryItemSchema, {
        name: "Bath Towels",
        stock_qty: 50,
        reorder_level: 10,
        supplier_id: "sup-123",
      });
      expect(item.success).toBe(true);

      const adjust = validateData(stockAdjustSchema, { quantity: 15 });
      expect(adjust.success).toBe(true);

      const invalidAdjust = validateData(stockAdjustSchema, { quantity: -5 });
      expect(invalidAdjust.success).toBe(false);

      const supplier = validateData(createSupplierSchema, {
        name: "Linen Co.",
        contact: "+1 800 555 0199",
      });
      expect(supplier.success).toBe(true);
    });

    it("validates menu item creation", () => {
      const menu = validateData(menuItemSchema, {
        name: "Chicken Biryani",
        category: "Main Course",
        price: "14.50",
        available: true,
      });
      expect(menu.success).toBe(true);

      const badPrice = validateData(menuItemSchema, {
        name: "Water",
        category: "Beverage",
        price: -1,
      });
      expect(badPrice.success).toBe(false);
    });
  });

  describe("Notice Board & Messaging Validation", () => {
    it("validates notice posting", () => {
      const res = validateData(noticeSchema, {
        title: "Staff Meeting Tomorrow",
        body: "Please attend the monthly briefing in Conference Room A.",
      });
      expect(res.success).toBe(true);
    });

    it("validates departmental and direct messages", () => {
      const deptMsg = validateData(staffMessageSchema, {
        content: "Need extra help in the kitchen",
        targetType: "DEPT",
        department: "Kitchen",
        is_urgent: true,
      });
      expect(deptMsg.success).toBe(true);

      const missingRecipient = validateData(staffMessageSchema, {
        content: "Direct message",
        targetType: "DIRECT",
        recipient_id: "",
      });
      expect(missingRecipient.success).toBe(false);
      if (!missingRecipient.success) {
        expect(missingRecipient.errors.recipient_id).toBeDefined();
      }
    });
  });

  describe("Bookings, Transfers, Orders & Billing Validation", () => {
    it("validates new booking with checkOut > checkIn", () => {
      const res = validateData(newBookingSchema, {
        guest_id: "guest-1",
        room_id: "room-1",
        check_in: "2026-12-01",
        check_out: "2026-12-05",
        advance_deposit: 100,
        payment_method: "cash",
      });
      expect(res.success).toBe(true);
    });

    it("rejects booking when checkOut <= checkIn", () => {
      const res = validateData(newBookingSchema, {
        guest_id: "guest-1",
        room_id: "room-1",
        check_in: "2026-12-05",
        check_out: "2026-12-01",
        payment_method: "cash",
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.errors.check_out).toBeDefined();
      }
    });

    it("validates room transfer and rejects transfer to same room", () => {
      const valid = validateData(roomTransferSchema, {
        current_room_id: "room-1",
        new_room_id: "room-2",
        reason: "AC maintenance",
      });
      expect(valid.success).toBe(true);

      const invalid = validateData(roomTransferSchema, {
        current_room_id: "room-1",
        new_room_id: "room-1",
      });
      expect(invalid.success).toBe(false);
      if (!invalid.success) {
        expect(invalid.errors.new_room_id).toBeDefined();
      }
    });

    it("validates food order cart", () => {
      const valid = validateData(foodOrderFormSchema, {
        booking_id: "booking-123",
        items: [{ item_id: "item-1", quantity: 2, price: 10 }],
        dietary_notes: "No onions",
      });
      expect(valid.success).toBe(true);

      const emptyCart = validateData(foodOrderFormSchema, {
        booking_id: "booking-123",
        items: [],
      });
      expect(emptyCart.success).toBe(false);
    });

    it("validates billing settlement discount limit", () => {
      const valid = validateData(billingCheckoutSchema, {
        room_charges: 200,
        food_charges: 50,
        other_charges: 10,
        discount: 30,
        payment_method: "card",
      });
      expect(valid.success).toBe(true);

      const excessiveDiscount = validateData(billingCheckoutSchema, {
        room_charges: 100,
        food_charges: 0,
        other_charges: 0,
        discount: 150,
        payment_method: "cash",
      });
      expect(excessiveDiscount.success).toBe(false);
      if (!excessiveDiscount.success) {
        expect(excessiveDiscount.errors.discount).toBeDefined();
      }
    });
  });

  describe("Compliance Console Validation", () => {
    it("validates export, hold creation, and hold release", () => {
      const exp = validateData(complianceExportSchema, {
        format: "json",
        reason: "Annual external audit requirements",
      });
      expect(exp.success).toBe(true);

      const hold = validateData(legalHoldSchema, {
        name: "Case #4902 Investigation",
        reason: "Preservation order issued by court",
      });
      expect(hold.success).toBe(true);

      const release = validateData(releaseHoldSchema, {
        releaseReason: "Investigation completed and concluded",
      });
      expect(release.success).toBe(true);
    });
  });
});
