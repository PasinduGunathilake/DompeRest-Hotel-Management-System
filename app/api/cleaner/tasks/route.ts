import { hasRole } from "@/lib/roles";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";

// GET /api/cleaner/tasks - Fetch tasks for the logged-in cleaner
// Returns: tasks assigned to this cleaner + unassigned pending tasks they can pick up
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const staffId = session.user.staff_id;
  const role = session.user.role;

  try {
    // For Owner/Manager: show ALL non-done tasks
    // For Cleaner: show their assigned tasks + unassigned pending tasks
    const whereClause =
      hasRole(role, ["Owner", "Manager"])
        ? { status: { in: ["pending", "assigned", "in_progress"] } }
        : {
            OR: [
              // Tasks assigned to this cleaner
              {
                assigned_to: staffId,
                status: { in: ["assigned", "in_progress"] },
              },
              // Unassigned pending tasks (available for pickup)
              {
                assigned_to: null,
                status: "pending",
              },
            ],
          };

    const tasks = await prisma.cleaningTask.findMany({
      where: whereClause as any,
      include: {
        room: true,
        cleaner: {
          select: {
            first_name: true,
            last_name: true,
          },
        },
      },
      orderBy: [{ priority: "desc" }, { created_at: "asc" }],
    });

    return NextResponse.json(tasks);
  } catch (error) {
    console.error("Failed to fetch cleaner tasks:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// PUT /api/cleaner/tasks - Start, pick up, or complete a cleaning task
export async function PUT(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { task_id, status } = body; // status: "in_progress" or "done"

    if (!task_id || !status) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const task = await prisma.cleaningTask.findUnique({
      where: { task_id },
      include: { room: true },
    });

    if (!task) {
      return NextResponse.json(
        { error: "Cleaning task not found" },
        { status: 404 }
      );
    }

    // If the task is unassigned (pending), auto-assign it to this cleaner
    const isPickup = task.status === "pending" && !task.assigned_to;

    // If NOT a pickup, verify the task belongs to this cleaner (unless Owner/Manager)
    if (
      !isPickup &&
      task.assigned_to !== session.user.staff_id &&
      !hasRole(session.user.role, ["Owner"]) &&
      session.user.role !== "Manager"
    ) {
      return NextResponse.json(
        { error: "Forbidden: Task assigned to another staff member" },
        { status: 403 }
      );
    }

    const result = await prisma.$transaction(async (tx: any) => {
      // 1. Update cleaning task
      const updateData: any = {
        status: status === "in_progress" ? "in_progress" : "done",
      };

      // Auto-assign if picking up a pending task
      if (isPickup || !task.assigned_to) {
        updateData.assigned_to = session.user.staff_id;
        updateData.assigned_at = new Date();
      }

      if (status === "in_progress") {
        updateData.started_at = new Date();
      }

      if (status === "done") {
        updateData.completed_at = new Date();
      }

      const updatedTask = await tx.cleaningTask.update({
        where: { task_id },
        data: updateData,
      });

      // 2. Update room status based on task state
      let nextRoomStatus: "Cleaning_In_Progress" | "Cleaned" =
        "Cleaning_In_Progress";
      if (status === "done") {
        nextRoomStatus = "Cleaned";
      }

      await tx.room.update({
        where: { room_id: task.room_id },
        data: { status: nextRoomStatus },
      });

      return updatedTask;
    });

    // Send notification to receptionist when room is Cleaned
    if (status === "done") {
      await createNotification({
        roleTarget: "Receptionist",
        type: "ROOM_READY",
        title: "Room Cleaned & Ready",
        message: `Room ${task.room.room_number} has been cleaned and is ready for inspection/check-in.`,
        link: "/receptionist",
      });
    }

    await logAction({
      staffId: session.user.staff_id,
      action:
        isPickup
          ? "PICKUP_CLEANING"
          : status === "in_progress"
          ? "START_CLEANING"
          : "FINISH_CLEANING",
      targetType: "CleaningTask",
      targetId: task_id,
      oldValue: task,
      newValue: result,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Failed to update cleaning task:", error);
    return NextResponse.json(
      { error: "Database transaction failed" },
      { status: 500 }
    );
  }
}
