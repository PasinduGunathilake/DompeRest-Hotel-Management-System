import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";

// GET /api/rates - Get all room rates
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const rates = await prisma.roomRate.findMany({
      orderBy: { created_at: "desc" }
    });
    return NextResponse.json(rates);
  } catch (error) {
    console.error("Failed to fetch rates:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// POST /api/rates - Create a new room rate (restricted to Owner/Manager)
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = session.user.role;
  if (role !== "Owner" && role !== "Manager") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { room_type, rate_name, price, start_date, end_date } = body;

    if (!room_type || !rate_name || !price) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const newRate = await prisma.roomRate.create({
      data: {
        room_type,
        rate_name,
        price: parseFloat(price),
        start_date: start_date ? new Date(start_date) : null,
        end_date: end_date ? new Date(end_date) : null,
        created_by: session.user.staff_id,
        is_active: true
      }
    });

    await logAction({
      staffId: session.user.staff_id,
      action: "CREATE_RATE",
      targetType: "RoomRate",
      targetId: newRate.rate_id,
      newValue: newRate
    });

    return NextResponse.json(newRate, { status: 201 });
  } catch (error) {
    console.error("Failed to create rate:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
