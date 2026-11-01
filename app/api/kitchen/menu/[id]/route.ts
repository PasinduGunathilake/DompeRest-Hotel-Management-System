import { hasRole } from "@/lib/roles";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (
    session.user.role !== "Cooker" &&
    session.user.role !== "Manager" &&
    !hasRole(session.user.role, ["Owner"])
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const resolvedParams = await params;
    const itemId = resolvedParams.id;

    if (!itemId) {
      return NextResponse.json({ error: "Missing item identifier" }, { status: 400 });
    }

    const item = await prisma.menuItem.findUnique({
      where: { item_id: itemId }
    });

    if (!item) {
      return NextResponse.json({ error: "Menu item not found" }, { status: 404 });
    }

    // Check if the item is part of any orders
    const orderItemCount = await prisma.orderItem.count({
      where: { item_id: itemId }
    });

    if (orderItemCount > 0) {
      return NextResponse.json(
        { error: "Cannot delete item with order history. Set it to 'Sold Out' instead to hide it." },
        { status: 400 }
      );
    }

    await prisma.menuItem.delete({
      where: { item_id: itemId }
    });

    // Log action
    await logAction({
      staffId: session.user.staff_id,
      action: "DELETE_MENU_ITEM",
      targetType: "MenuItem",
      targetId: itemId,
      oldValue: item
    });

    return NextResponse.json({ success: true, message: "Menu item deleted successfully" });
  } catch (error) {
    console.error("Failed to delete menu item:", error);
    return NextResponse.json({ error: "Failed to delete menu item" }, { status: 500 });
  }
}
