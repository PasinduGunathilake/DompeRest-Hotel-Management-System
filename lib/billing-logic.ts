import { z } from "zod";

export const createStaffSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["Owner", "Manager", "Receptionist", "Cooker", "Cleaner"]),
  first_name: z.string().min(1, "First name is required"),
  last_name: z.string().min(1, "Last name is required"),
  department: z.string().min(1, "Department is required"),
  contact_number: z.string().min(7, "Valid contact number required"),
  email: z.string().email("Invalid email format"),
  salary: z.number().positive("Salary must be positive"),
});

export const createBookingSchema = z.object({
  guest_id: z.string().min(1, "Guest ID is required"),
  room_id: z.string().min(1, "Room ID is required"),
  check_in: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: "Invalid check-in date",
  }),
  check_out: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: "Invalid check-out date",
  }),
}).refine((data) => new Date(data.check_out) > new Date(data.check_in), {
  message: "Check-out date must be after check-in date",
  path: ["check_out"],
});

export interface RoomRateItem {
  start_date?: Date | null;
  end_date?: Date | null;
  price: number;
  rate_name: string;
}

export function calculateStayPricing(
  checkIn: Date,
  checkOut: Date,
  baseRate: number,
  seasonalRates: RoomRateItem[] = []
) {
  if (checkOut <= checkIn) {
    throw new Error("Check-out date must be after check-in date");
  }

  let totalRoomCost = 0;
  const itemizedStay: Array<{ date: string; rate_name: string; price: number }> = [];
  const tempDate = new Date(checkIn);

  while (tempDate < checkOut) {
    const currentDateStr = tempDate.toISOString().split("T")[0];
    const targetDate = new Date(currentDateStr);

    const seasonal = seasonalRates.find((r) => {
      if (!r.start_date || !r.end_date) return false;
      const start = new Date(r.start_date.toISOString().split("T")[0]);
      const end = new Date(r.end_date.toISOString().split("T")[0]);
      return targetDate >= start && targetDate <= end;
    });

    const price = seasonal ? seasonal.price : baseRate;
    const rate_name = seasonal ? seasonal.rate_name : "Base Rate";

    totalRoomCost += price;
    itemizedStay.push({ date: currentDateStr, rate_name, price });
    tempDate.setDate(tempDate.getDate() + 1);
  }

  return {
    nights: itemizedStay.length,
    roomCharges: totalRoomCost,
    itemizedStay,
  };
}

export function calculateBillGrandTotal(params: {
  roomCharges: number;
  foodCharges: number;
  otherCharges?: number;
  discount?: number;
  taxRate?: number; // e.g. 0.10 for 10%
}) {
  const roomCharges = Math.max(0, params.roomCharges);
  const foodCharges = Math.max(0, params.foodCharges);
  const otherCharges = Math.max(0, params.otherCharges || 0);
  const discount = Math.max(0, params.discount || 0);
  const taxRate = Math.max(0, params.taxRate || 0);

  const subtotal = roomCharges + foodCharges + otherCharges - discount;
  const taxableAmount = Math.max(0, subtotal);
  const taxAmount = taxableAmount * taxRate;
  const grandTotal = taxableAmount + taxAmount;

  return {
    subtotal: Number(subtotal.toFixed(2)),
    taxAmount: Number(taxAmount.toFixed(2)),
    grandTotal: Number(grandTotal.toFixed(2)),
  };
}

export function isRoomAvailable(
  targetCheckIn: Date,
  targetCheckOut: Date,
  existingBookings: Array<{ check_in: Date; check_out: Date; status: string }>
): boolean {
  const activeBookings = existingBookings.filter(
    (b) => b.status === "Reserved" || b.status === "Checked_In"
  );

  for (const booking of activeBookings) {
    const existingStart = new Date(booking.check_in);
    const existingEnd = new Date(booking.check_out);

    // Overlap occurs if new check_in < existing check_out AND new check_out > existing check_in
    if (targetCheckIn < existingEnd && targetCheckOut > existingStart) {
      return false;
    }
  }

  return true;
}
