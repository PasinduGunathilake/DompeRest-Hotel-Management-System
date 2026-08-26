import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();

  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const staffId = session.user.staff_id;
  const role = session.user.role;

  try {
    const notifications = await prisma.notification.findMany({
      where: {
        is_read: false,
        OR: [
          { recipient: staffId },
          {
            recipient: null,
            OR: [
              { role_target: null },
              { role_target: role }
            ]
          }
        ]
      },
      orderBy: {
        created_at: "desc"
      }
    });

    return NextResponse.json(notifications);
  } catch (error) {
    console.error("Failed to fetch unread notifications:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
