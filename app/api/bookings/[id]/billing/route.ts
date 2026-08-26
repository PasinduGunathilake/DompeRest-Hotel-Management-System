import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";

export async function GET(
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

    const booking = await prisma.booking.findUnique({
      where: { booking_id: id },
      include: {
        guest: true,
        room: true,
        food_orders: {
          include: {
            items: {
              include: {
                menu_item: true
              }
            }
          }
        }
      }
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking record not found" }, { status: 404 });
    }

    // Resolve pricing rates for room stay
    const checkInDate = new Date(booking.check_in);
    const checkOutDate = new Date(booking.check_out);
    const roomType = booking.room.room_type;

    const rates = await prisma.roomRate.findMany({
      where: { room_type: roomType, is_active: true }
    });

    const baseRate = rates.find((r: any) => !r.start_date && !r.end_date);
    let totalRoomCost = 0;
    const itemizedStay = [];
    const tempDate = new Date(checkInDate);

    while (tempDate < checkOutDate) {
      const currentDateStr = tempDate.toISOString().split("T")[0];
      const targetDate = new Date(currentDateStr);

      const seasonalRate = rates.find((r: any) => {
        if (!r.start_date || !r.end_date) return false;
        const start = new Date(r.start_date.toISOString().split("T")[0]);
        const end = new Date(r.end_date.toISOString().split("T")[0]);
        return targetDate >= start && targetDate <= end;
      });

      const resolvedRate = seasonalRate || baseRate;
      if (resolvedRate) {
        totalRoomCost += Number(resolvedRate.price);
        itemizedStay.push({
          date: currentDateStr,
          rate_name: resolvedRate.rate_name,
          price: Number(resolvedRate.price)
        });
      }

      tempDate.setDate(tempDate.getDate() + 1);
    }

    const nights = itemizedStay.length;

    // Fetch existing payments (deposits / refunds) for advance paid calculation
    const payments = await prisma.payment.findMany({
      where: { booking_id: id }
    });

    const advancePaid = payments.reduce(
      (sum: number, p: any) => sum + (Number(p.amount) - Number(p.refund_amount)),
      0
    );

    return NextResponse.json({
      booking,
      nights,
      room_charges: totalRoomCost,
      itemized_stay: itemizedStay,
      advance_paid: advancePaid
    });
  } catch (error) {
    console.error("Failed to query billing data:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
