import { hasRole } from "@/lib/roles";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Restrict to Owners and Managers
  const role = session.user.role;
  if (!hasRole(role, ["Owner", "Manager"])) {
    return NextResponse.json({ error: "Forbidden: Restricted to Managers and Owners" }, { status: 403 });
  }

  try {
    // 1. Fetch total rooms
    const totalRooms = await prisma.room.count();

    // 2. Fetch bookings for occupancy calculations
    const bookings = await prisma.booking.findMany({
      include: {
        room: true
      }
    });

    // 3. Fetch bills for room charges vs food charges breakdown
    const bills = await prisma.bill.findMany({
      orderBy: {
        generated_at: "asc"
      }
    });

    // 4. Fetch attendance records
    const attendance = await prisma.attendance.findMany({
      include: {
        staff: {
          select: {
            staff_id: true,
            first_name: true,
            last_name: true,
            role: true,
            department: true
          }
        }
      },
      orderBy: {
        date: "desc"
      }
    });

    // 5. Fetch payment transactions for transaction exporter
    const payments = await prisma.payment.findMany({
      include: {
        booking: {
          include: {
            guest: true,
            room: true
          }
        },
        cashier: {
          select: {
            first_name: true,
            last_name: true
          }
        }
      },
      orderBy: {
        paid_at: "desc"
      }
    });

    return NextResponse.json({
      totalRooms,
      bookings,
      bills,
      attendance,
      payments
    });
  } catch (error) {
    console.error("Failed to load reports data:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
