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

    const body = await request.json();
    const { new_room_id, reason } = body;

    if (!new_room_id) {
      return NextResponse.json(
        { error: "Target new_room_id is required" },
        { status: 400 }
      );
    }

    // 1. Fetch current active booking
    const booking = await prisma.booking.findUnique({
      where: { booking_id: id },
      include: { room: true, guest: true },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    if (booking.status !== "Checked_In") {
      return NextResponse.json(
        { error: "Only active Checked_In bookings can be transferred" },
        { status: 400 }
      );
    }

    if (booking.room_id === new_room_id) {
      return NextResponse.json(
        { error: "Guest is already checked into this room" },
        { status: 400 }
      );
    }

    // 2. Fetch target room info outside for names/numbers or do it all inside transaction
    const targetRoom = await prisma.room.findUnique({
      where: { room_id: new_room_id },
    });

    if (!targetRoom) {
      return NextResponse.json({ error: "Target room not found" }, { status: 404 });
    }

    const oldRoomId = booking.room_id;
    const oldRoomNumber = booking.room.room_number;

    // 3. Execute atomic room transfer transaction
    const result = await prisma.$transaction(async (tx: any) => {
      // a. Atomically transition target room to Occupied if it is currently Available or Cleaned
      const targetUpdateResult = await tx.room.updateMany({
        where: {
          room_id: new_room_id,
          status: { in: ["Available", "Cleaned"] },
        },
        data: {
          status: "Occupied",
        },
      });

      if (targetUpdateResult.count === 0) {
        throw new Error("TARGET_ROOM_NOT_AVAILABLE");
      }

      // b. Mark old room as Dirty
      await tx.room.update({
        where: { room_id: oldRoomId },
        data: { status: "Dirty" },
      });

      // c. Auto-create cleaning task for previous room
      await tx.cleaningTask.create({
        data: {
          room_id: oldRoomId,
          status: "pending",
          priority: 2, // High priority room transfer cleanup
          notes: `Automated task created on room transfer from ${oldRoomNumber} to ${targetRoom.room_number}. Reason: ${reason || "Guest room transfer"}.`,
        },
      });

      // d. Reassign booking to new room
      const updatedBooking = await tx.booking.update({
        where: { booking_id: id },
        data: { room_id: new_room_id },
        include: { room: true, guest: true },
      });

      return updatedBooking;
    });

    // 4. Log audit trail
    await logAction({
      staffId: session.user.staff_id,
      action: "TRANSFER_ROOM",
      targetType: "Booking",
      targetId: id,
      oldValue: { room_id: oldRoomId, room_number: oldRoomNumber },
      newValue: {
        room_id: new_room_id,
        room_number: targetRoom.room_number,
        reason: reason || null,
      },
    });

    return NextResponse.json({
      message: `Successfully transferred guest ${booking.guest.name} from Room ${oldRoomNumber} to Room ${targetRoom.room_number}`,
      booking: result,
    });
  } catch (err: any) {
    if (err?.message === "TARGET_ROOM_NOT_AVAILABLE") {
      return NextResponse.json(
        { error: "Target room is no longer available" },
        { status: 409 }
      );
    }

    console.error("Failed to process room transfer:", err);
    return NextResponse.json(
      { error: "Room transfer transaction failed" },
      { status: 500 }
    );
  }
}
