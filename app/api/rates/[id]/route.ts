import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";
import { requireRole } from "@/lib/auth";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  const { session, error } = await requireRole(["Owner", "Manager"]);
  if (error) return error;

  try {
    const resolvedParams = await params;
    const { id } = resolvedParams;

    const body = await request.json();
    const { room_type, rate_name, price, start_date, end_date, is_active } = body;

    const oldRate = await prisma.roomRate.findUnique({
      where: { rate_id: id }
    });

    if (!oldRate) {
      return NextResponse.json({ error: "Rate not found" }, { status: 404 });
    }

    const updatedRate = await prisma.roomRate.update({
      where: { rate_id: id },
      data: {
        room_type: room_type || undefined,
        rate_name: rate_name || undefined,
        price: price ? parseFloat(price) : undefined,
        start_date: start_date === null ? null : start_date ? new Date(start_date) : undefined,
        end_date: end_date === null ? null : end_date ? new Date(end_date) : undefined,
        is_active: is_active !== undefined ? is_active : undefined
      }
    });

    await logAction({
      staffId: session.user.staff_id,
      action: "UPDATE_RATE",
      targetType: "RoomRate",
      targetId: id,
      oldValue: oldRate,
      newValue: updatedRate
    });

    return NextResponse.json(updatedRate);
  } catch (err) {
    console.error("Failed to update rate:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  const { session, error } = await requireRole(["Owner", "Manager"]);
  if (error) return error;

  try {
    const resolvedParams = await params;
    const { id } = resolvedParams;

    const oldRate = await prisma.roomRate.findUnique({
      where: { rate_id: id }
    });

    if (!oldRate) {
      return NextResponse.json({ error: "Rate not found" }, { status: 404 });
    }

    await prisma.roomRate.delete({
      where: { rate_id: id }
    });

    await logAction({
      staffId: session.user.staff_id,
      action: "DELETE_RATE",
      targetType: "RoomRate",
      targetId: id,
      oldValue: oldRate
    });

    return NextResponse.json({ message: "Rate deleted successfully" });
  } catch (error) {
    console.error("Failed to delete rate:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
