import { hasRole } from "@/lib/roles";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";

// GET /api/rooms - List all rooms
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const rooms = await prisma.room.findMany({
      orderBy: { room_number: "asc" }
    });
    return NextResponse.json(rooms);
  } catch (error) {
    console.error("Failed to fetch rooms:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// POST /api/rooms - Create a new room (restricted to Owner/Manager)
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = session.user.role;
  if (!hasRole(role, ["Owner", "Manager"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { room_number, room_type, floor, amenities } = body;

    if (!room_number || !room_type || !floor) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const existingRoom = await prisma.room.findUnique({
      where: { room_number }
    });

    if (existingRoom) {
      return NextResponse.json({ error: "Room number already exists" }, { status: 400 });
    }

    const newRoom = await prisma.room.create({
      data: {
        room_number,
        room_type,
        floor: parseInt(floor),
        amenities: amenities || [],
        status: "Available"
      }
    });

    await logAction({
      staffId: session.user.staff_id,
      action: "CREATE_ROOM",
      targetType: "Room",
      targetId: newRoom.room_id,
      newValue: newRoom
    });

    return NextResponse.json(newRoom, { status: 201 });
  } catch (error) {
    console.error("Failed to create room:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
