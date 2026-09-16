import { NextResponse } from "next/server";
import { prisma, withDatabaseRetry } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  const { session, error: authError } = await requireRole(["Owner", "Manager", "Receptionist"]);
  if (authError) return authError;

  try {
    const resolvedParams = await params;
    const { id } = resolvedParams;

    if (!id) {
      return NextResponse.json({ error: "Booking ID is required" }, { status: 400 });
    }

    const booking = await withDatabaseRetry(() =>
      prisma.booking.findUnique({
        where: { booking_id: id },
        include: {
          guest: true,
          room: true,
          food_orders: {
            include: {
              items: {
                include: {
                  menu_item: true,
                },
              },
            },
          },
        },
      })
    );

    if (!booking) {
      return NextResponse.json({ error: `Booking record '${id}' not found in database.` }, { status: 404 });
    }

    // Resolve pricing rates for room stay
    const checkInDate = new Date(booking.check_in);
    const checkOutDate = new Date(booking.check_out);
    const roomType = booking.room?.room_type || "Standard";

    const rates = await withDatabaseRetry(() =>
      prisma.roomRate.findMany({
        where: { room_type: roomType, is_active: true },
      })
    );

    const baseRate = rates.find((r: any) => !r.start_date && !r.end_date) || rates[0];
    let totalRoomCost = 0;
    const itemizedStay = [];
    const tempDate = new Date(checkInDate);

    // If check-in and check-out are identical, count as at least 1 night stay
    const effectiveCheckOut = checkOutDate <= checkInDate
      ? new Date(new Date(checkInDate).setDate(checkInDate.getDate() + 1))
      : checkOutDate;

    while (tempDate < effectiveCheckOut) {
      const currentDateStr = tempDate.toISOString().split("T")[0];
      const targetDate = new Date(currentDateStr);

      const seasonalRate = rates.find((r: any) => {
        if (!r.start_date || !r.end_date) return false;
        try {
          const start = new Date(new Date(r.start_date).toISOString().split("T")[0]);
          const end = new Date(new Date(r.end_date).toISOString().split("T")[0]);
          return targetDate >= start && targetDate <= end;
        } catch {
          return false;
        }
      });

      const resolvedRate = seasonalRate || baseRate;
      const ratePrice = resolvedRate ? Number(resolvedRate.price) : 100;
      const rateName = resolvedRate ? resolvedRate.rate_name : `Standard ${roomType} Rate`;

      totalRoomCost += ratePrice;
      itemizedStay.push({
        date: currentDateStr,
        rate_name: rateName,
        price: ratePrice,
      });

      tempDate.setDate(tempDate.getDate() + 1);
    }

    const nights = itemizedStay.length;

    // Fetch existing payments (deposits / refunds) for advance paid calculation
    const payments = await withDatabaseRetry(() =>
      prisma.payment.findMany({
        where: { booking_id: id },
      })
    );

    const advancePaid = payments.reduce(
      (sum: number, p: any) => sum + (Number(p.amount || 0) - Number(p.refund_amount || 0)),
      0
    );

    return NextResponse.json({
      booking,
      nights,
      room_charges: totalRoomCost,
      itemized_stay: itemizedStay,
      advance_paid: advancePaid,
    });
  } catch (error: any) {
    console.error("Failed to query billing data:", error);
    return NextResponse.json(
      {
        error: error?.message || "Database connection error while retrieving billing details.",
        code: error?.code || "DB_ERROR",
      },
      { status: 500 }
    );
  }
}

