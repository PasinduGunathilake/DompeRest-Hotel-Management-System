import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";
import { requireRole } from "@/lib/auth";

// GET /api/inventory - Fetch all stock items with supplier details
export async function GET() {
  const { session, error } = await requireRole(["Owner", "Manager", "Receptionist"]);
  if (error) return error;

  try {
    const items = await prisma.inventory.findMany({
      include: {
        supplier: true
      },
      orderBy: {
        name: "asc"
      }
    });

    return NextResponse.json(items);
  } catch (err) {
    console.error("Failed to fetch inventory:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// POST /api/inventory - Handle restocking, consumption, or creation of stock items
export async function POST(request: Request) {
  const { session, error } = await requireRole(["Owner", "Manager", "Receptionist"]);
  if (error) return error;

  try {
    const body = await request.json();
    const { action } = body; // "restock" | "consume" | "create"

    if (!action) {
      return NextResponse.json({ error: "Missing action specifier" }, { status: 400 });
    }

    if (action === "create") {
      const { name, stock_qty, reorder_level, supplier_id } = body;

      if (!name || stock_qty === undefined || reorder_level === undefined || !supplier_id) {
        return NextResponse.json({ error: "Missing required fields for creation" }, { status: 400 });
      }

      const supplierExists = await prisma.supplier.findUnique({
        where: { supplier_id }
      });

      if (!supplierExists) {
        return NextResponse.json({ error: "Supplier not found" }, { status: 404 });
      }

      const newItem = await prisma.inventory.create({
        data: {
          name,
          stock_qty: parseInt(stock_qty),
          reorder_level: parseInt(reorder_level),
          supplier_id
        },
        include: {
          supplier: true
        }
      });

      // Audit log
      await logAction({
        staffId: session.user.staff_id,
        action: "CREATE_INVENTORY_ITEM",
        targetType: "Inventory",
        targetId: newItem.item_id,
        newValue: newItem
      });

      // Low Stock check on creation
      if (newItem.stock_qty <= newItem.reorder_level) {
        await triggerLowStockNotifications(newItem.name, newItem.stock_qty, newItem.reorder_level);
      }

      return NextResponse.json(newItem, { status: 201 });
    }

    // For Restock / Consume actions
    const { item_id } = body;
    if (!item_id) {
      return NextResponse.json({ error: "Missing item identifier" }, { status: 400 });
    }

    const currentItem = await prisma.inventory.findUnique({
      where: { item_id },
      include: { supplier: true }
    });

    if (!currentItem) {
      return NextResponse.json({ error: "Inventory item not found" }, { status: 404 });
    }

    let updatedItem;

    if (action === "restock") {
      const { quantityToAdd } = body;
      const qty = parseInt(quantityToAdd);

      if (isNaN(qty) || qty <= 0) {
        return NextResponse.json({ error: "Invalid restock quantity" }, { status: 400 });
      }

      updatedItem = await prisma.inventory.update({
        where: { item_id },
        data: {
          stock_qty: {
            increment: qty
          }
        },
        include: { supplier: true }
      });

      await logAction({
        staffId: session.user.staff_id,
        action: "RESTOCK_INVENTORY",
        targetType: "Inventory",
        targetId: item_id,
        oldValue: { stock_qty: currentItem.stock_qty },
        newValue: { stock_qty: updatedItem.stock_qty, added: qty }
      });
    } else if (action === "consume") {
      const { quantityToConsume } = body;
      const qty = parseInt(quantityToConsume);

      if (isNaN(qty) || qty <= 0) {
        return NextResponse.json({ error: "Invalid consumption quantity" }, { status: 400 });
      }

      // Atomic conditional update to eliminate race condition and prevent negative stock
      const updateResult = await prisma.inventory.updateMany({
        where: {
          item_id,
          stock_qty: { gte: qty },
        },
        data: {
          stock_qty: {
            decrement: qty,
          },
        },
      });

      if (updateResult.count === 0) {
        return NextResponse.json(
          { error: "Insufficient stock available" },
          { status: 409 }
        );
      }

      // Fetch the updated item to return and log audit action
      updatedItem = await prisma.inventory.findUnique({
        where: { item_id },
        include: { supplier: true },
      });

      if (updatedItem) {
        await logAction({
          staffId: session.user.staff_id,
          action: "CONSUME_INVENTORY",
          targetType: "Inventory",
          targetId: item_id,
          oldValue: { stock_qty: currentItem.stock_qty },
          newValue: { stock_qty: updatedItem.stock_qty, consumed: qty },
        });

        // Low Stock Trigger Check
        if (updatedItem.stock_qty <= updatedItem.reorder_level) {
          await triggerLowStockNotifications(
            updatedItem.name,
            updatedItem.stock_qty,
            updatedItem.reorder_level
          );
        }
      }
    } else {
      return NextResponse.json({ error: "Unsupported action type" }, { status: 400 });
    }

    return NextResponse.json(updatedItem);
  } catch (error) {
    console.error("Inventory transaction failed:", error);
    return NextResponse.json({ error: "Transaction failed" }, { status: 500 });
  }
}

// Helper to trigger notifications to Owners and Managers
async function triggerLowStockNotifications(name: string, stockQty: number, reorderLevel: number) {
  const message = `Stock level alert: "${name}" is at or below its safety reorder level (${stockQty} units remaining, safety level is ${reorderLevel}).`;
  
  // Notify Managers
  await createNotification({
    roleTarget: "Manager",
    type: "LOW_STOCK_WARNING",
    title: "Low Stock Warning",
    message,
    link: "/inventory"
  });

  // Notify Owners
  await createNotification({
    roleTarget: "Owner",
    type: "LOW_STOCK_WARNING",
    title: "Low Stock Warning",
    message,
    link: "/inventory"
  });
}
