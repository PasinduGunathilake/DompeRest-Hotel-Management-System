import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";
import { requireRole } from "@/lib/auth";

export async function POST(request: Request) {
  const { session, error } = await requireRole(["Owner", "Manager", "Receptionist"]);
  if (error) return error;

  try {
    const body = await request.json();
    const {
      guest_id,
      room_id,
      check_in,
      check_out,
      advance_deposit,
      payment_method,
      reference_number,
    } = body;

    if (!guest_id || !room_id || !check_in || !check_out) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const checkInDate = new Date(check_in);
    const checkOutDate = new Date(check_out);

    if (isNaN(checkInDate.getTime()) || isNaN(checkOutDate.getTime()) || checkOutDate <= checkInDate) {
      return NextResponse.json({ error: "Invalid check-in or check-out dates" }, { status: 400 });
    }

    const parsedDeposit = advance_deposit ? parseFloat(advance_deposit) : 0;

    // Check if check-in is today or earlier vs future date
    const todayMidnight = new Date();
    todayMidnight.setHours(0, 0, 0, 0);

    const checkInMidnight = new Date(checkInDate);
    checkInMidnight.setHours(0, 0, 0, 0);

    const isTodayCheckIn = checkInMidnight.getTime() <= todayMidnight.getTime();

    // Create the booking in a transaction with atomic check-and-update to guarantee data integrity
    const result = await prisma.$transaction(async (tx: any) => {
      // 1. Verify target room exists
      const existingRoom = await tx.room.findUnique({
        where: { room_id },
      });

      if (!existingRoom) {
        throw new Error("ROOM_NOT_FOUND");
      }

      // 2. Check for stay-date overlaps with existing active bookings
      const overlappingBooking = await tx.booking.findFirst({
        where: {
          room_id,
          status: { in: ["Reserved", "Checked_In"] },
          AND: [
            { check_in: { lt: checkOutDate } },
            { check_out: { gt: checkInDate } },
          ],
        },
      });

      if (overlappingBooking) {
        throw new Error("ROOM_OVERLAPPING_BOOKING");
      }

      // 3. Handle immediate Check-In vs Future Reservation
      if (isTodayCheckIn) {
        // For immediate check-in, atomically update room to Occupied if Available or Cleaned
        const roomUpdateResult = await tx.room.updateMany({
          where: {
            room_id,
            status: { in: ["Available", "Cleaned"] },
          },
          data: {
            status: "Occupied",
          },
        });

        if (roomUpdateResult.count === 0) {
          throw new Error("ROOM_NOT_AVAILABLE");
        }
      }

      // 4. Create booking record
      const booking = await tx.booking.create({
        data: {
          guest_id,
          room_id,
          check_in: checkInDate,
          check_out: checkOutDate,
          status: isTodayCheckIn ? "Checked_In" : "Reserved",
        },
      });

      // 5. Create advance deposit payment if provided
      let advancePayment = null;
      if (parsedDeposit > 0) {
        advancePayment = await tx.payment.create({
          data: {
            booking_id: booking.booking_id,
            amount: parsedDeposit,
            method: payment_method || "cash",
            reference_no: reference_number || null,
            status: "paid",
            processed_by: session.user.staff_id,
          },
        });
      }

      return { booking, advancePayment, isTodayCheckIn };
    });

    await logAction({
      staffId: session.user.staff_id,
      action: result.isTodayCheckIn ? "REGISTER_CHECK_IN" : "CREATE_FUTURE_RESERVATION",
      targetType: "Booking",
      targetId: result.booking.booking_id,
      newValue: result,
    });

    return NextResponse.json(result.booking, { status: 201 });
  } catch (error: any) {
    if (error?.message === "ROOM_NOT_FOUND") {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }
    if (error?.message === "ROOM_NOT_AVAILABLE") {
      return NextResponse.json({ error: "Room is not available for immediate check-in" }, { status: 400 });
    }
    if (error?.message === "ROOM_OVERLAPPING_BOOKING") {
      return NextResponse.json({ error: "Room is already reserved or occupied for the selected dates" }, { status: 409 });
    }

    console.error("Failed to register booking:", error);
    return NextResponse.json({ error: "Database transaction failed" }, { status: 500 });
  }
}
