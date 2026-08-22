import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const resolvedParams = await params;
    const { id } = resolvedParams;

    const room = await prisma.room.findUnique({
      where: { room_id: id }
    });

    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    // Find latest pending/assigned cleaning task for this room, or create one
    let task = await prisma.cleaningTask.findFirst({
      where: {
        room_id: id,
        status: { in: ["pending", "assigned", "in_progress"] }
      }
    });

    if (task) {
      // Upgrade existing task to urgent priority
      const updateData: any = { 
        priority: 2, 
        notes: (task.notes ? task.notes + " " : "") + "[URGENT REQUESTED BY RECEPTION]" 
      };

      // If unassigned, try to auto-assign
      if (!task.assigned_to) {
        const cleaners = await prisma.staff.findMany({ where: { role: "Cleaner", is_active: true } });
        if (cleaners.length > 0) {
          const counts = await Promise.all(
            cleaners.map(async (c: any) => ({
              staff_id: c.staff_id,
              count: await prisma.cleaningTask.count({
                where: { assigned_to: c.staff_id, status: { in: ["assigned", "in_progress"] } }
              })
            }))
          );
          counts.sort((a, b) => a.count - b.count);
          updateData.assigned_to = counts[0].staff_id;
          updateData.assigned_at = new Date();
          updateData.status = "assigned";
        }
      }

      task = await prisma.cleaningTask.update({
        where: { task_id: task.task_id },
        data: updateData
      });
    } else {
      // Create new urgent task and auto-assign
      let assignedCleanerId: string | null = null;
      const cleaners = await prisma.staff.findMany({ where: { role: "Cleaner", is_active: true } });
      if (cleaners.length > 0) {
        const counts = await Promise.all(
          cleaners.map(async (c: any) => ({
            staff_id: c.staff_id,
            count: await prisma.cleaningTask.count({
              where: { assigned_to: c.staff_id, status: { in: ["assigned", "in_progress"] } }
            })
          }))
        );
        counts.sort((a, b) => a.count - b.count);
        assignedCleanerId = counts[0].staff_id;
      }

      task = await prisma.cleaningTask.create({
        data: {
          room_id: id,
          priority: 2,
          notes: "URGENT REQUESTED BY RECEPTION",
          assigned_to: assignedCleanerId,
          assigned_at: assignedCleanerId ? new Date() : null,
          status: assignedCleanerId ? "assigned" : "pending",
        }
      });
    }

    // Dispatch warning notification to all cleaners
    await createNotification({
      roleTarget: "Cleaner",
      type: "URGENT_CLEANING",
      title: "Urgent Cleaning Alert",
      message: `Room ${room.room_number} needs urgent cleaning.`,
      link: "/cleaner"
    });

    await logAction({
      staffId: session.user.staff_id,
      action: "MARK_CLEANING_URGENT",
      targetType: "Room",
      targetId: id,
      newValue: task
    });

    return NextResponse.json({ success: true, task });
  } catch (error) {
    console.error("Failed to mark cleaning urgent:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
