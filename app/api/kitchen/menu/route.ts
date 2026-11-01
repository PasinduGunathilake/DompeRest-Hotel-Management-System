import { hasRole } from "@/lib/roles";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";

// GET /api/kitchen/menu - Get all catalog menu items
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const menuItems = await prisma.menuItem.findMany({
      orderBy: {
        category: "asc"
      }
    });
    return NextResponse.json(menuItems);
  } catch (error) {
    console.error("Failed to fetch menu items:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// POST /api/kitchen/menu - Create a new menu item
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Restrict to cooker, manager, owner
  if (
    session.user.role !== "Cooker" &&
    session.user.role !== "Manager" &&
    !hasRole(session.user.role, ["Owner"])
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { name, category, price, available } = body;

    if (!name || !category || price === undefined || price === null) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const newItem = await prisma.menuItem.create({
      data: {
        name,
        category,
        price: parseFloat(price),
        available: available !== undefined ? Boolean(available) : true
      }
    });

    // Log action
    await logAction({
      staffId: session.user.staff_id,
      action: "CREATE_MENU_ITEM",
      targetType: "MenuItem",
      targetId: newItem.item_id,
      newValue: newItem
    });

    return NextResponse.json(newItem, { status: 201 });
  } catch (error) {
    console.error("Failed to create menu item:", error);
    return NextResponse.json({ error: "Failed to create menu item" }, { status: 500 });
  }
}

// PUT /api/kitchen/menu - Update a menu item details or toggle availability
export async function PUT(request: Request) {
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
    const body = await request.json();
    const { item_id, name, category, price, available } = body;

    if (!item_id || !name || !category || price === undefined || price === null) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const oldItem = await prisma.menuItem.findUnique({
      where: { item_id }
    });

    if (!oldItem) {
      return NextResponse.json({ error: "Menu item not found" }, { status: 404 });
    }

    const updatedItem = await prisma.menuItem.update({
      where: { item_id },
      data: {
        name,
        category,
        price: parseFloat(price),
        available: Boolean(available)
      }
    });

    // Log action
    await logAction({
      staffId: session.user.staff_id,
      action: "UPDATE_MENU_ITEM",
      targetType: "MenuItem",
      targetId: item_id,
      oldValue: oldItem,
      newValue: updatedItem
    });

    return NextResponse.json(updatedItem);
  } catch (error) {
    console.error("Failed to update menu item:", error);
    return NextResponse.json({ error: "Failed to update menu item" }, { status: 500 });
  }
}
