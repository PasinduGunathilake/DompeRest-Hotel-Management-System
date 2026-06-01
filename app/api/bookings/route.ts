import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { guest_id, room_id, check_in, check_out } = body;

    if (!guest_id || !room_id || !check_in || !check_out) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const room = await prisma.room.findUnique({
      where: { room_id }
    });

    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 444 });
    }

    if (room.status !== "Available") {
      return NextResponse.json({ error: "Room is not available for check-in" }, { status: 400 });
    }

    // Create the booking in a transaction to guarantee data integrity
    const result = await prisma.$transaction(async (tx) => {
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

      return booking;
    });

    await logAction({
      staffId: session.user.staff_id,
      action: "REGISTER_CHECK_IN",
      targetType: "Booking",
      targetId: result.booking_id,
      newValue: result
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("Failed to register booking:", error);
    return NextResponse.json({ error: "Database transaction failed" }, { status: 500 });
  }
}
