import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";
import { requireRole } from "@/lib/auth";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  const { session, error } = await requireRole(["Owner", "Manager", "Receptionist"]);
  if (error) return error;

  try {
    const resolvedParams = await params;
    const { id } = resolvedParams;

    // Fetch target booking
    const booking = await prisma.booking.findUnique({
      where: { booking_id: id },
      include: { room: true, guest: true },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking record not found" }, { status: 404 });
    }

    if (booking.status !== "Reserved") {
      return NextResponse.json(
        { error: `Booking cannot be checked in because current status is '${booking.status}'` },
        { status: 400 }
      );
    }

    // Execute atomic check-in transaction
    const result = await prisma.$transaction(async (tx: any) => {
      // 1. Atomically set room status to Occupied if it is currently Available or Cleaned
      const roomUpdateResult = await tx.room.updateMany({
        where: {
          room_id: booking.room_id,
          status: { in: ["Available", "Cleaned"] },
        },
        data: {
          status: "Occupied",
        },
      });

      if (roomUpdateResult.count === 0) {
        throw new Error("ROOM_NOT_READY");
      }

      // 2. Update booking status to Checked_In
      const updatedBooking = await tx.booking.update({
        where: { booking_id: id },
        data: { status: "Checked_In" },
        include: { room: true, guest: true },
      });

      return updatedBooking;
    });

    await logAction({
      staffId: session.user.staff_id,
      action: "CHECKIN_RESERVED_BOOKING",
      targetType: "Booking",
      targetId: id,
      oldValue: { status: "Reserved" },
      newValue: { status: "Checked_In", room_status: "Occupied" },
    });

    return NextResponse.json({
      message: `Successfully checked in guest ${booking.guest.name} to Room ${booking.room.room_number}`,
      booking: result,
    });
  } catch (err: any) {
    if (err?.message === "ROOM_NOT_READY") {
      return NextResponse.json(
        { error: "Room is not in Available or Cleaned status. Please inspect/clean the room before check-in." },
        { status: 409 }
      );
    }

    console.error("Failed to process check-in for reserved booking:", err);
    return NextResponse.json(
      { error: "Check-in transaction failed" },
      { status: 500 }
    );
  }
}
