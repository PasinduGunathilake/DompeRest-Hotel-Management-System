import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";

// GET /api/kitchen/orders - Fetch kitchen orders
// Kanban: placed (New), preparing (Preparing), served (Served Today)
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const orders = await prisma.foodOrder.findMany({
      where: {
        OR: [
          { status: { in: ["placed", "preparing"] } },
          {
            status: "served",
            placed_at: {
              gte: startOfToday
            }
          }
        ]
      },
      include: {
        booking: {
          include: {
            room: true,
            guest: true
          }
        },
        items: {
          include: {
            menu_item: true
          }
        }
      },
      orderBy: {
        placed_at: "asc"
      }
    });

    return NextResponse.json(orders);
  } catch (error) {
    console.error("Failed to fetch kitchen orders:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// POST /api/kitchen/orders - Place a new food order (used by receptionist)
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { booking_id, items } = body; // items: Array<{ item_id: string, quantity: number, price: number }>

    if (!booking_id || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Missing required fields or empty items list" }, { status: 400 });
    }

    // Check if booking exists and is active (Checked_In)
    const booking = await prisma.booking.findUnique({
      where: { booking_id },
      include: { room: true }
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    if (booking.status !== "Checked_In") {
      return NextResponse.json({ error: "Cannot order food for an inactive booking" }, { status: 400 });
    }

    // Calculate total
    const total = items.reduce((sum: number, item: any) => sum + item.quantity * item.price, 0);

    const result = await prisma.$transaction(async (tx: any) => {
      // 1. Create the food order
      const newOrder = await tx.foodOrder.create({
        data: {
          booking_id,
          total,
          status: "placed",
          items: {
            create: items.map(item => ({
              item_id: item.item_id,
              quantity: item.quantity,
              price: item.price
            }))
          }
        },
        include: {
          items: {
            include: {
              menu_item: true
            }
          }
        }
      });

      return newOrder;
    });

    // Notify kitchen staff (Cooker)
    await createNotification({
      roleTarget: "Cooker",
      type: "NEW_FOOD_ORDER",
      title: "New Food Order",
      message: `New food order placed for Room ${booking.room.room_number}. Total: $${total.toFixed(2)}`,
      link: "/kitchen"
    });

    // Log the action
    await logAction({
      staffId: session.user.staff_id,
      action: "PLACE_FOOD_ORDER",
      targetType: "FoodOrder",
      targetId: result.order_id,
      newValue: result
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("Failed to place food order:", error);
    return NextResponse.json({ error: "Failed to place order transaction" }, { status: 500 });
  }
}

// PUT /api/kitchen/orders - Update status of food order (placed -> preparing -> served)
export async function PUT(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { order_id, status } = body; // status can be "placed", "preparing", "served", "cancelled"

    if (!order_id || !status) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const order = await prisma.foodOrder.findUnique({
      where: { order_id },
      include: {
        booking: {
          include: {
            room: true
          }
        }
      }
    });

    if (!order) {
      return NextResponse.json({ error: "Food order not found" }, { status: 404 });
    }

    const oldStatus = order.status;

    const result = await prisma.foodOrder.update({
      where: { order_id },
      data: { status },
      include: {
        items: {
          include: {
            menu_item: true
          }
        }
      }
    });

    // Send notification back to Receptionists if order is served
    if (status === "served" && oldStatus !== "served") {
      await createNotification({
        roleTarget: "Receptionist",
        type: "FOOD_ORDER_SERVED",
        title: "Food Order Served",
        message: `Food order for Room ${order.booking.room.room_number} has been served.`,
        link: `/receptionist/billing/${order.booking_id}`
      });
    }

    // Log action
    await logAction({
      staffId: session.user.staff_id,
      action: "UPDATE_FOOD_ORDER_STATUS",
      targetType: "FoodOrder",
      targetId: order_id,
      oldValue: { status: oldStatus },
      newValue: { status }
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Failed to update food order:", error);
    return NextResponse.json({ error: "Failed to update order status" }, { status: 500 });
  }
}
