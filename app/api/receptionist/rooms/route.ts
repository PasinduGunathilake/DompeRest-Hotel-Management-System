import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const rooms = await prisma.room.findMany({
      include: {
        bookings: {
          where: {
            status: "Checked_In"
          },
          include: {
            guest: true
          }
        }
      },
      orderBy: { room_number: "asc" }
    });

    return NextResponse.json(rooms);
  } catch (error) {
    console.error("Failed to fetch receptionist rooms data:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
