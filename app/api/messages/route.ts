import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";

// GET /api/messages - Retrieve staff messages & staff directory for messaging
export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const departmentFilter = searchParams.get("department");
  const urgentOnly = searchParams.get("urgent") === "true";
  const query = searchParams.get("query")?.toLowerCase() || "";

  try {
    // 1. Fetch messages where user is sender, recipient, or department is ALL or matches user's department/role
    const userRole = session.user.role;
    const userStaffId = session.user.staff_id;

    // Map role to standard department keys
    const roleDeptMap: Record<string, string[]> = {
      SystemAdmin: ["MANAGEMENT", "ALL", "KITCHEN", "HOUSEKEEPING", "FRONT_DESK"],
      Owner: ["MANAGEMENT", "ALL", "KITCHEN", "HOUSEKEEPING", "FRONT_DESK"],
      Manager: ["MANAGEMENT", "ALL", "KITCHEN", "HOUSEKEEPING", "FRONT_DESK"],
      Receptionist: ["FRONT_DESK", "ALL", "KITCHEN", "HOUSEKEEPING"],
      Cooker: ["KITCHEN", "ALL"],
      Cleaner: ["HOUSEKEEPING", "ALL"],
    };

    const allowedDepts = roleDeptMap[userRole] || ["ALL"];

    // 24-hour expiration threshold
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    // Asynchronously cleanup expired messages older than 24 hours
    prisma.staffMessage
      .deleteMany({
        where: {
          created_at: {
            lt: twentyFourHoursAgo,
          },
        },
      })
      .catch((err) => console.error("Auto-cleanup expired messages error:", err));

    const whereClause: any = {
      created_at: {
        gte: twentyFourHoursAgo,
      },
      OR: [
        { sender_id: userStaffId },
        { recipient_id: userStaffId },
        { department: { in: allowedDepts } },
      ],
    };

    if (departmentFilter && departmentFilter !== "ALL_VISIBLE") {
      whereClause.department = departmentFilter;
    }

    if (urgentOnly) {
      whereClause.is_urgent = true;
    }

    if (query) {
      whereClause.content = { contains: query, mode: "insensitive" };
    }

    const [messages, staffList] = await Promise.all([
      prisma.staffMessage.findMany({
        where: whereClause,
        include: {
          sender: {
            select: {
              staff_id: true,
              first_name: true,
              last_name: true,
              role: true,
              department: true,
            },
          },
          recipient: {
            select: {
              staff_id: true,
              first_name: true,
              last_name: true,
              role: true,
              department: true,
            },
          },
        },
        orderBy: {
          created_at: "desc",
        },
        take: 100,
      }),
      prisma.staff.findMany({
        where: {
          is_active: true,
        },
        select: {
          staff_id: true,
          first_name: true,
          last_name: true,
          role: true,
          department: true,
        },
        orderBy: {
          first_name: "asc",
        },
      }),
    ]);

    return NextResponse.json({ messages, staffList });
  } catch (error) {
    console.error("Failed to fetch staff messages:", error);
    return NextResponse.json({ error: "Database error fetching messages" }, { status: 500 });
  }
}

// POST /api/messages - Post a new internal message
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { content, department, recipient_id, is_urgent } = body;

    if (!content || !content.trim()) {
      return NextResponse.json({ error: "Message content cannot be empty" }, { status: 400 });
    }

    // Default to "ALL" if neither recipient nor department specified
    const targetDept = department || (recipient_id ? null : "ALL");

    const newMessage = await prisma.staffMessage.create({
      data: {
        sender_id: session.user.staff_id,
        recipient_id: recipient_id || null,
        department: targetDept,
        content: content.trim(),
        is_urgent: Boolean(is_urgent),
      },
      include: {
        sender: {
          select: {
            staff_id: true,
            first_name: true,
            last_name: true,
            role: true,
            department: true,
          },
        },
        recipient: {
          select: {
            staff_id: true,
            first_name: true,
            last_name: true,
            role: true,
            department: true,
          },
        },
      },
    });

    // If marked urgent or directed, send a system notification
    if (is_urgent || recipient_id) {
      const targetLabel = recipient_id
        ? "Direct Message"
        : `${targetDept} Channel`;

      const notificationPayload: any = {
        type: is_urgent ? "URGENT_STAFF_MESSAGE" : "STAFF_MESSAGE",
        title: is_urgent ? "🚨 Urgent Staff Comms Alert" : `Message in ${targetLabel}`,
        message: `${session.user.name} (${session.user.role}): "${content.length > 80 ? content.slice(0, 77) + "..." : content}"`,
        link: "/notices",
      };

      if (recipient_id) {
        notificationPayload.recipientId = recipient_id;
      } else if (targetDept === "KITCHEN") {
        notificationPayload.roleTarget = "Cooker";
      } else if (targetDept === "HOUSEKEEPING") {
        notificationPayload.roleTarget = "Cleaner";
      } else if (targetDept === "FRONT_DESK") {
        notificationPayload.roleTarget = "Receptionist";
      } else if (targetDept === "MANAGEMENT") {
        notificationPayload.roleTarget = "Manager";
      }

      await createNotification(notificationPayload);
    }

    // Audit log
    await logAction({
      staffId: session.user.staff_id,
      action: "SEND_STAFF_MESSAGE",
      targetType: "StaffMessage",
      targetId: newMessage.message_id,
      newValue: {
        department: targetDept,
        recipient_id,
        is_urgent,
      },
    });

    return NextResponse.json(newMessage, { status: 201 });
  } catch (error: any) {
    console.error("Failed to post staff message:", error);
    return NextResponse.json({ error: error?.message || "Failed to send message" }, { status: 500 });
  }
}
