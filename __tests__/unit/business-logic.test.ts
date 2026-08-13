import { describe, it, expect } from "vitest";
import {
  calculateStayPricing,
  calculateBillGrandTotal,
  createStaffSchema,
  createBookingSchema,
} from "@/lib/billing-logic";

describe("Business Logic: Stay Pricing & Duration Calculation", () => {
  it("correctly calculates room charges for a standard 3-night stay at base rate", () => {
    const checkIn = new Date("2026-08-01");
    const checkOut = new Date("2026-08-04");
    const baseRate = 100;

    const result = calculateStayPricing(checkIn, checkOut, baseRate);

    expect(result.nights).toBe(3);
    expect(result.roomCharges).toBe(300);
    expect(result.itemizedStay).toHaveLength(3);
    expect(result.itemizedStay[0].price).toBe(100);
  });

  it("applies seasonal rates over base rates when dates overlap", () => {
    const checkIn = new Date("2026-08-01");
    const checkOut = new Date("2026-08-04");
    const baseRate = 100;
    const seasonalRates = [
      {
        start_date: new Date("2026-08-02"),
        end_date: new Date("2026-08-03"),
        price: 150,
        rate_name: "Peak Summer Rate",
      },
    ];

    const result = calculateStayPricing(checkIn, checkOut, baseRate, seasonalRates);

    expect(result.nights).toBe(3);
    // Night 1 (Aug 1): 100, Night 2 (Aug 2): 150, Night 3 (Aug 3): 150 -> Total: 400
    expect(result.roomCharges).toBe(400);
    expect(result.itemizedStay[1].rate_name).toBe("Peak Summer Rate");
  });

  it("throws an error if check-out date is on or before check-in date", () => {
    const checkIn = new Date("2026-08-04");
    const checkOut = new Date("2026-08-02");

    expect(() => calculateStayPricing(checkIn, checkOut, 100)).toThrow(
      "Check-out date must be after check-in date"
    );
  });
});

describe("Business Logic: Bill Grand Total & Tax Calculation", () => {
  it("calculates subtotal, tax amount, and grand total accurately", () => {
    const result = calculateBillGrandTotal({
      roomCharges: 300,
      foodCharges: 50,
      otherCharges: 20,
      discount: 10,
      taxRate: 0.1, // 10% tax
    });

    // Subtotal: 300 + 50 + 20 - 10 = 360
    // Tax (10%): 36
    // Grand Total: 396
    expect(result.subtotal).toBe(360);
    expect(result.taxAmount).toBe(36);
    expect(result.grandTotal).toBe(396);
  });

  it("handles zero discount and zero tax correctly", () => {
    const result = calculateBillGrandTotal({
      roomCharges: 200,
      foodCharges: 30,
    });

    expect(result.subtotal).toBe(230);
    expect(result.taxAmount).toBe(0);
    expect(result.grandTotal).toBe(230);
  });
});

describe("Zod Validation Schemas", () => {
  describe("createStaffSchema", () => {
    it("validates correct staff payload", () => {
      const validPayload = {
        username: "johndoe",
        password: "securepassword123",
        role: "Receptionist",
        first_name: "John",
        last_name: "Doe",
        department: "Front Desk",
        contact_number: "0771234567",
        email: "john.doe@example.com",
        salary: 45000,
      };

      const parsed = createStaffSchema.safeParse(validPayload);
      expect(parsed.success).toBe(true);
    });

    it("rejects invalid email formats", () => {
      const invalidPayload = {
        username: "johndoe",
        password: "securepassword123",
        role: "Receptionist",
        first_name: "John",
        last_name: "Doe",
        department: "Front Desk",
        contact_number: "0771234567",
        email: "not-an-email",
        salary: 45000,
      };

      const parsed = createStaffSchema.safeParse(invalidPayload);
      expect(parsed.success).toBe(false);
      if (!parsed.success) {
        const emailError = parsed.error.issues.find((i) => i.path.includes("email"));
        expect(emailError?.message).toBe("Invalid email format");
      }
    });

    it("rejects missing required fields", () => {
      const invalidPayload = {
        username: "jd", // too short
        password: "123", // too short
      };

      const parsed = createStaffSchema.safeParse(invalidPayload);
      expect(parsed.success).toBe(false);
    });
  });

  describe("createBookingSchema", () => {
    it("validates correct booking dates", () => {
      const validBooking = {
        guest_id: "guest-123",
        room_id: "room-456",
        check_in: "2026-08-10T14:00:00Z",
        check_out: "2026-08-15T11:00:00Z",
      };

      const parsed = createBookingSchema.safeParse(validBooking);
      expect(parsed.success).toBe(true);
    });

    it("rejects booking when check-out is prior to check-in", () => {
      const invalidBooking = {
        guest_id: "guest-123",
        room_id: "room-456",
        check_in: "2026-08-15T14:00:00Z",
        check_out: "2026-08-10T11:00:00Z",
      };

      const parsed = createBookingSchema.safeParse(invalidBooking);
      expect(parsed.success).toBe(false);
    });
  });
});
