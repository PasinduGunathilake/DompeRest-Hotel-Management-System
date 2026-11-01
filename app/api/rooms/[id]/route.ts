import { hasRole } from "@/lib/roles";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const resolvedParams = await params;
    const { id } = resolvedParams;

    const body = await request.json();
    const { room_number, room_type, floor, amenities, status } = body;

    const oldRoom = await prisma.room.findUnique({
      where: { room_id: id }
    });

    if (!oldRoom) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    // Role verification: Cleaners/Receptionists can change room status but not metadata
    const role = session.user.role;
    if (!hasRole(role, ["Owner", "Manager"])) {
      // If they are cleaner/receptionist, only allow updating status field
      if (room_number || room_type || floor || amenities) {
        return NextResponse.json({ error: "Forbidden: Cannot edit room config metadata" }, { status: 403 });
      }
    }

    const updatedRoom = await prisma.room.update({
      where: { room_id: id },
      data: {
        room_number: room_number || undefined,
        room_type: room_type || undefined,
        floor: floor ? parseInt(floor) : undefined,
        amenities: amenities || undefined,
        status: status || undefined
      }
    });

    await logAction({
      staffId: session.user.staff_id,
      action: "UPDATE_ROOM",
      targetType: "Room",
      targetId: id,
      oldValue: oldRoom,
      newValue: updatedRoom
    });

    return NextResponse.json(updatedRoom);
  } catch (error) {
    console.error("Failed to update room:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = session.user.role;
  if (!hasRole(role, ["Owner", "Manager"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const resolvedParams = await params;
    const { id } = resolvedParams;

    const oldRoom = await prisma.room.findUnique({
      where: { room_id: id },
      include: {
        _count: {
          select: {
            bookings: true,
            cleaning_tasks: true,
          },
        },
      },
    });

    if (!oldRoom) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    // Check for relational records (bookings or cleaning tasks)
    const bookingCount = oldRoom._count.bookings;
    const cleaningTaskCount = oldRoom._count.cleaning_tasks;

    if (bookingCount > 0 || cleaningTaskCount > 0) {
      const dependencies: string[] = [];
      if (bookingCount > 0) {
        dependencies.push(`${bookingCount} booking(s)`);
      }
      if (cleaningTaskCount > 0) {
        dependencies.push(`${cleaningTaskCount} cleaning task(s)`);
      }

      return NextResponse.json(
        {
          error: `Cannot delete room ${oldRoom.room_number} because it has associated dependent records: ${dependencies.join(", ")}. Dependent records must be removed or reassigned first.`,
          dependencies: {
            bookings: bookingCount,
            cleaning_tasks: cleaningTaskCount,
          },
        },
        { status: 409 }
      );
    }

    await prisma.room.delete({
      where: { room_id: id },
    });

    await logAction({
      staffId: session.user.staff_id,
      action: "DELETE_ROOM",
      targetType: "Room",
      targetId: id,
      oldValue: oldRoom,
    });

    return NextResponse.json({ message: "Room deleted successfully" });
  } catch (error: any) {
    if (error?.code === "P2003") {
      return NextResponse.json(
        {
          error: "Cannot delete room due to foreign key constraints with linked records. Please remove or reassign dependent records first.",
        },
        { status: 409 }
      );
    }
    console.error("Failed to delete room:", error);
    return NextResponse.json({ error: "Database error while deleting room" }, { status: 500 });
  }
}
