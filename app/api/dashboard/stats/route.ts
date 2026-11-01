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

  const role = session.user.role;
  if (!hasRole(role, ["Owner", "Manager"])) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  try {
    // 1. Room Status Counts
    const rooms = await prisma.room.findMany({
      select: { status: true },
    });
    
    const roomStats = rooms.reduce(
      (acc: any, room: any) => {
        acc.total++;
        if (room.status === "Available") acc.available++;
        else if (room.status === "Occupied") acc.occupied++;
        else if (room.status === "Dirty") acc.dirty++;
        else if (room.status === "Cleaning_In_Progress") acc.cleaning++;
        else if (room.status === "Cleaned") acc.cleaned++;
        return acc;
      },
      { total: 0, available: 0, occupied: 0, dirty: 0, cleaning: 0, cleaned: 0 }
    );

    // 2. Inventory Alert count (stock_qty <= reorder_level)
    const allInventory = await prisma.inventory.findMany({
      select: { stock_qty: true, reorder_level: true },
    });
    const lowStockCount = allInventory.filter(
      (item: any) => item.stock_qty <= item.reorder_level
    ).length;

    // 3. Kitchen Orders Status Counts (placed, preparing, served)
    const foodOrders = await prisma.foodOrder.findMany({
      select: { status: true },
    });

    const kitchenStats = foodOrders.reduce(
      (acc: any, order: any) => {
        if (order.status === "placed") acc.placed++;
        else if (order.status === "preparing") acc.preparing++;
        else if (order.status === "served") acc.served++;
        return acc;
      },
      { placed: 0, preparing: 0, served: 0 }
    );

    // 4. Staff Present today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const presentStaffCount = await prisma.attendance.count({
      where: {
        date: today,
        status: "present",
      },
    });

    // 5. Recent 5 Audit Logs (with staff details)
    const recentAuditLogs = await prisma.auditLog.findMany({
      take: 5,
      orderBy: { created_at: "desc" },
      include: {
        staff: {
          select: {
            first_name: true,
            last_name: true,
            role: true,
          },
        },
      },
    });

    // 6. Recent 5 Notifications
    const recentNotifications = await prisma.notification.findMany({
      take: 5,
      orderBy: { created_at: "desc" },
    });

    return NextResponse.json({
      roomStats,
      lowStockCount,
      kitchenStats,
      presentStaffCount,
      recentAuditLogs,
      recentNotifications,
    });
  } catch (error) {
    console.error("Failed to gather dashboard stats:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
