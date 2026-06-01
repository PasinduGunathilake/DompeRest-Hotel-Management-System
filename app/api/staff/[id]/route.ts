import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const currentUserRole = session.user.role;
  if (currentUserRole !== "Owner" && currentUserRole !== "Manager") {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const body = await req.json();
    const { is_active, salary, department, contact_number } = body;

    // Find the target staff member
    const targetStaff = await prisma.staff.findUnique({
      where: { staff_id: id }
    });

    if (!targetStaff) {
      return NextResponse.json({ error: "Staff member not found" }, { status: 404 });
    }

    // Role restriction rules for edits:
    // - Managers cannot edit/deactivate Owners or other Managers.
    if (currentUserRole === "Manager") {
      if (targetStaff.role === "Owner" || targetStaff.role === "Manager") {
        return NextResponse.json(
          { error: "Managers cannot edit Owner or Manager accounts." },
          { status: 403 }
        );
      }
    }

    // Cannot deactivate oneself
    if (id === session.user.staff_id && is_active === false) {
      return NextResponse.json(
        { error: "You cannot deactivate your own account." },
        { status: 400 }
      );
    }

    // Build update data
    const updateData: any = {};
    if (is_active !== undefined) updateData.is_active = is_active;
    if (salary !== undefined) updateData.salary = parseFloat(salary);
    if (department !== undefined) updateData.department = department;
    if (contact_number !== undefined) updateData.contact_number = contact_number;

    const updatedStaff = await prisma.staff.update({
      where: { staff_id: id },
      data: updateData,
    });

    // Log audit trail
    await logAction({
      staffId: session.user.staff_id,
      action: "UPDATE_STAFF",
      targetType: "Staff",
      targetId: id,
      oldValue: {
        is_active: targetStaff.is_active,
        salary: targetStaff.salary,
        department: targetStaff.department,
        contact_number: targetStaff.contact_number,
      },
      newValue: {
        is_active: updatedStaff.is_active,
        salary: updatedStaff.salary,
        department: updatedStaff.department,
        contact_number: updatedStaff.contact_number,
      },
    });

    return NextResponse.json({
      message: "Staff member updated successfully",
      staff: updatedStaff,
    });
  } catch (error) {
    console.error("Failed to update staff member:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
