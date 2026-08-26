import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { room_type, check_in, check_out } = body;

    if (!room_type || !check_in || !check_out) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const checkInDate = new Date(check_in);
    const checkOutDate = new Date(check_out);

    if (checkOutDate <= checkInDate) {
      return NextResponse.json({ error: "Check-out date must be after check-in" }, { status: 400 });
    }

    // Fetch all active rates for this room type
    const rates = await prisma.roomRate.findMany({
      where: {
        room_type,
        is_active: true
      }
    });

    const baseRate = rates.find((r: any) => !r.start_date && !r.end_date);
    if (!baseRate) {
      return NextResponse.json({ error: "No base rate configured for this room type" }, { status: 400 });
    }

    let totalCost = 0;
    const itemized = [];
    const tempDate = new Date(checkInDate);

    // Iterate through each night of the stay
    while (tempDate < checkOutDate) {
      const currentDateStr = tempDate.toISOString().split("T")[0];
      const targetDate = new Date(currentDateStr);

      // Find if there is a matching seasonal rate for this night
      const seasonalRate = rates.find((r: any) => {
        if (!r.start_date || !r.end_date) return false;
        const start = new Date(r.start_date.toISOString().split("T")[0]);
        const end = new Date(r.end_date.toISOString().split("T")[0]);
        return targetDate >= start && targetDate <= end;
      });

      const resolvedRate = seasonalRate || baseRate;
      totalCost += Number(resolvedRate.price);
      itemized.push({
        date: currentDateStr,
        rate_name: resolvedRate.rate_name,
        price: Number(resolvedRate.price)
      });

      tempDate.setDate(tempDate.getDate() + 1);
    }

    const nightsCount = itemized.length;

    return NextResponse.json({
      total: totalCost,
      nights: nightsCount,
      average_nightly: totalCost / nightsCount,
      itemized
    });
  } catch (error) {
    console.error("Failed to resolve pricing rates:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
