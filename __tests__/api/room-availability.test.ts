import { describe, it, expect } from "vitest";
import { isRoomAvailable } from "@/lib/billing-logic";

describe("Integration: Room Availability & Overlap Checks", () => {
  const existingBookings = [
    {
      check_in: new Date("2026-08-10T14:00:00Z"),
      check_out: new Date("2026-08-15T11:00:00Z"),
      status: "Checked_In",
    },
    {
      check_in: new Date("2026-08-20T14:00:00Z"),
      check_out: new Date("2026-08-25T11:00:00Z"),
      status: "Reserved",
    },
    {
      check_in: new Date("2026-08-01T14:00:00Z"),
      check_out: new Date("2026-08-05T11:00:00Z"),
      status: "Cancelled", // Should be ignored in overlap checks
    },
  ];

  it("allows booking for completely non-overlapping dates", () => {
    // Dates: Aug 5 - Aug 9 (Before existing Aug 10-15 booking)
    const available = isRoomAvailable(
      new Date("2026-08-05T14:00:00Z"),
      new Date("2026-08-09T11:00:00Z"),
      existingBookings
    );

    expect(available).toBe(true);
  });

  it("prevents double-booking when new booking starts inside an existing booking", () => {
    // New: Aug 12 - Aug 17 (Overlaps existing Aug 10-15)
    const available = isRoomAvailable(
      new Date("2026-08-12T14:00:00Z"),
      new Date("2026-08-17T11:00:00Z"),
      existingBookings
    );

    expect(available).toBe(false);
  });

  it("prevents double-booking when new booking completely encompasses an existing booking", () => {
    // New: Aug 8 - Aug 17 (Encompasses existing Aug 10-15)
    const available = isRoomAvailable(
      new Date("2026-08-08T14:00:00Z"),
      new Date("2026-08-17T11:00:00Z"),
      existingBookings
    );

    expect(available).toBe(false);
  });

  it("allows booking on dates of cancelled previous bookings", () => {
    // New: Aug 2 - Aug 4 (Same as cancelled Aug 1-5 booking)
    const available = isRoomAvailable(
      new Date("2026-08-02T14:00:00Z"),
      new Date("2026-08-04T11:00:00Z"),
      existingBookings
    );

    expect(available).toBe(true);
  });

  it("allows back-to-back booking on exact check-out time", () => {
    // Existing ends Aug 15 at 11:00. New starts Aug 15 at 14:00.
    const available = isRoomAvailable(
      new Date("2026-08-15T14:00:00Z"),
      new Date("2026-08-19T11:00:00Z"),
      existingBookings
    );

    expect(available).toBe(true);
  });
});
