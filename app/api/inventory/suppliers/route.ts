import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const suppliers = await prisma.supplier.findMany({
      orderBy: {
        name: "asc"
      },
      include: {
        _count: {
          select: { inventory: true }
        }
      }
    });
    return NextResponse.json(suppliers);
  } catch (error) {
    console.error("Failed to fetch suppliers:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// POST /api/inventory/suppliers - Create a new supplier
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { name, contact } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: "Supplier name is required" }, { status: 400 });
    }

    if (!contact || !contact.trim()) {
      return NextResponse.json({ error: "Contact number is required" }, { status: 400 });
    }

    // Check for duplicate supplier name (case-insensitive)
    const existing = await prisma.supplier.findFirst({
      where: {
        name: {
          equals: name.trim(),
          mode: "insensitive"
        }
      }
    });

    if (existing) {
      return NextResponse.json(
        { error: `A supplier named "${existing.name}" already exists` },
        { status: 409 }
      );
    }

    const newSupplier = await prisma.supplier.create({
      data: {
        name: name.trim(),
        contact: contact.trim()
      }
    });

    // Audit log
    await logAction({
      staffId: session.user.staff_id,
      action: "CREATE_SUPPLIER",
      targetType: "Supplier",
      targetId: newSupplier.supplier_id,
      newValue: newSupplier
    });

    return NextResponse.json(newSupplier, { status: 201 });
  } catch (error) {
    console.error("Failed to create supplier:", error);
    return NextResponse.json({ error: "Failed to create supplier" }, { status: 500 });
  }
}

// DELETE /api/inventory/suppliers - Remove a supplier
// Query params: id (required), reassignTo (optional supplier_id), forceDelete (optional "true")
export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const supplierId = searchParams.get("id");
    const reassignTo = searchParams.get("reassignTo");
    const forceDelete = searchParams.get("forceDelete") === "true";

    if (!supplierId) {
      return NextResponse.json({ error: "Supplier ID is required" }, { status: 400 });
    }

    const supplier = await prisma.supplier.findUnique({
      where: { supplier_id: supplierId },
      include: {
        inventory: {
          select: { item_id: true, name: true }
        },
        _count: {
          select: { inventory: true }
        }
      }
    });

    if (!supplier) {
      return NextResponse.json({ error: "Supplier not found" }, { status: 404 });
    }

    const linkedCount = supplier._count.inventory;

    // If supplier has linked items and no resolution strategy is provided, return conflict details
    if (linkedCount > 0 && !reassignTo && !forceDelete) {
      return NextResponse.json(
        {
          error: `Cannot remove "${supplier.name}" — ${linkedCount} inventory item(s) are linked.`,
          conflict: true,
          linkedCount,
          linkedItems: supplier.inventory.map(i => i.name),
          supplierId: supplier.supplier_id,
          supplierName: supplier.name
        },
        { status: 409 }
      );
    }

    // Strategy 1: Reassign all linked items to another supplier, then delete
    if (reassignTo) {
      const targetSupplier = await prisma.supplier.findUnique({
        where: { supplier_id: reassignTo }
      });
      if (!targetSupplier) {
        return NextResponse.json({ error: "Target supplier for reassignment not found" }, { status: 404 });
      }

      await prisma.inventory.updateMany({
        where: { supplier_id: supplierId },
        data: { supplier_id: reassignTo }
      });

      await logAction({
        staffId: session.user.staff_id,
        action: "REASSIGN_INVENTORY_SUPPLIER",
        targetType: "Supplier",
        targetId: supplierId,
        oldValue: { supplier: supplier.name, itemCount: linkedCount },
        newValue: { reassignedTo: targetSupplier.name }
      });
    }

    // Strategy 2: Force delete — remove all linked inventory items first
    if (forceDelete && linkedCount > 0) {
      await prisma.inventory.deleteMany({
        where: { supplier_id: supplierId }
      });

      await logAction({
        staffId: session.user.staff_id,
        action: "FORCE_DELETE_SUPPLIER_INVENTORY",
        targetType: "Supplier",
        targetId: supplierId,
        oldValue: { supplier: supplier.name, deletedItems: supplier.inventory.map(i => i.name) }
      });
    }

    // Now delete the supplier
    await prisma.supplier.delete({
      where: { supplier_id: supplierId }
    });

    await logAction({
      staffId: session.user.staff_id,
      action: "DELETE_SUPPLIER",
      targetType: "Supplier",
      targetId: supplierId,
      oldValue: { name: supplier.name, contact: supplier.contact }
    });

    return NextResponse.json({
      success: true,
      deleted: supplier.name,
      strategy: reassignTo ? "reassigned" : forceDelete ? "force_deleted" : "direct"
    });
  } catch (error) {
    console.error("Failed to delete supplier:", error);
    return NextResponse.json({ error: "Failed to delete supplier" }, { status: 500 });
  }
}
