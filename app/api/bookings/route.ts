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

    // Create the booking in a transaction with atomic check-and-update to guarantee data integrity
    const result = await prisma.$transaction(async (tx: any) => {
      // 1. Atomically verify room exists and is Available/Cleaned by updating its status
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
        // Find if room exists to provide precise error message
        const existingRoom = await tx.room.findUnique({
          where: { room_id },
        });

        if (!existingRoom) {
          throw new Error("ROOM_NOT_FOUND");
        }
        throw new Error("ROOM_NOT_AVAILABLE");
      }

      // 2. Check for date overlaps with existing active bookings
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

      // 3. Create booking
      const booking = await tx.booking.create({
        data: {
          guest_id,
          room_id,
          check_in: checkInDate,
          check_out: checkOutDate,
          status: "Checked_In", // Directly checking them in as per reception flow
        },
      });

      // 4. Create advance deposit payment if provided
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

      return { booking, advancePayment };
    });

    await logAction({
      staffId: session.user.staff_id,
      action: "REGISTER_CHECK_IN",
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
      return NextResponse.json({ error: "Room is not available for check-in" }, { status: 400 });
    }
    if (error?.message === "ROOM_OVERLAPPING_BOOKING") {
      return NextResponse.json({ error: "Room is already booked for the selected dates" }, { status: 409 });
    }

    console.error("Failed to register booking:", error);
    return NextResponse.json({ error: "Database transaction failed" }, { status: 500 });
  }
}
