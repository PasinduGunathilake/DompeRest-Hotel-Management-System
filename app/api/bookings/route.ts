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

    const room = await prisma.room.findUnique({
      where: { room_id }
    });

    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    if (room.status !== "Available") {
      return NextResponse.json({ error: "Room is not available for check-in" }, { status: 400 });
    }

    const parsedDeposit = advance_deposit ? parseFloat(advance_deposit) : 0;

    // Create the booking in a transaction to guarantee data integrity
    const result = await prisma.$transaction(async (tx: any) => {
      // 1. Create booking
      const booking = await tx.booking.create({
        data: {
          guest_id,
          room_id,
          check_in: new Date(check_in),
          check_out: new Date(check_out),
          status: "Checked_In" // Directly checking them in as per reception flow
        }
      });

      // 2. Set room to Occupied
      await tx.room.update({
        where: { room_id },
        data: { status: "Occupied" }
      });

      // 3. Create advance deposit payment if provided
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
      newValue: result
    });

    return NextResponse.json(result.booking, { status: 201 });
  } catch (error) {
    console.error("Failed to register booking:", error);
    return NextResponse.json({ error: "Database transaction failed" }, { status: 500 });
  }
}
