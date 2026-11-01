import { hasRole } from "@/lib/roles";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";

// GET /api/notices - Retrieve all notices (newest first)
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const notices = await prisma.notice.findMany({
      include: {
        creator: {
          select: {
            first_name: true,
            last_name: true,
            role: true
          }
        }
      },
      orderBy: {
        created_at: "desc"
      }
    });

    return NextResponse.json(notices);
  } catch (error) {
    console.error("Failed to fetch notices:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// POST /api/notices - Publish a new notice (Managers/Owners only)
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Authorize: Owner / Manager only
  const role = session.user.role;
  if (!hasRole(role, ["Owner", "Manager"])) {
    return NextResponse.json({ error: "Forbidden: Publishing notices is restricted to Managers and Owners." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { title, body: noticeBody } = body;

    if (!title || !noticeBody) {
      return NextResponse.json({ error: "Missing title or body content" }, { status: 400 });
    }

    const newNotice = await prisma.notice.create({
      data: {
        title,
        body: noticeBody,
        created_by: session.user.staff_id
      },
      include: {
        creator: {
          select: {
            first_name: true,
            last_name: true,
            role: true
          }
        }
      }
    });

    // Create system notification broadcast (recipient is null)
    await createNotification({
      type: "NEW_NOTICE",
      title: "New Bulletin Notice",
      message: `${session.user.name} (${session.user.role}) published: "${title}"`,
      link: "/notices"
    });

    // Log action
    await logAction({
      staffId: session.user.staff_id,
      action: "PUBLISH_NOTICE",
      targetType: "Notice",
      targetId: newNotice.notice_id,
      newValue: newNotice
    });

    return NextResponse.json(newNotice, { status: 201 });
  } catch (error) {
    console.error("Failed to publish notice:", error);
    return NextResponse.json({ error: "Failed to publish notice" }, { status: 500 });
  }
}
