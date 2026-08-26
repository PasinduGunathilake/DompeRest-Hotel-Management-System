import { NextResponse } from "next/server";
import { prisma, withDatabaseRetry } from "@/lib/prisma";
import { requireOwnerAuth } from "@/lib/compliance/auth";
import { logComplianceAccess } from "@/lib/compliance/logger";

export async function GET(req: Request) {
  const auth = await requireOwnerAuth(req, "VIEW_COMPLIANCE_HOLDS");
  if (!auth.isOwner) {
    return auth.errorResponse!;
  }

  try {
    const holds = await withDatabaseRetry(() =>
      prisma.complianceHold.findMany({
        orderBy: { created_at: "desc" },
        include: {
          _count: {
            select: { logs: true },
          },
        },
      })
    );

    return NextResponse.json({ holds }, { headers: { "Cache-Control": "no-store" } });
  } catch (error: any) {
    console.error("Error fetching compliance holds:", error);
    return NextResponse.json({ error: "Failed to fetch holds" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireOwnerAuth(req, "CREATE_COMPLIANCE_HOLD");
  if (!auth.isOwner) {
    return auth.errorResponse!;
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { name, reason, scopeFilter } = body;

  if (!name || typeof name !== "string" || name.trim().length < 3) {
    return NextResponse.json(
      { error: "Hold name must be at least 3 characters long" },
      { status: 400 }
    );
  }

  if (!reason || typeof reason !== "string" || reason.trim().length < 5) {
    return NextResponse.json(
      { error: "A valid business or legal justification (at least 5 characters) is required" },
      { status: 400 }
    );
  }

  try {
    const hold = await prisma.complianceHold.create({
      data: {
        name: name.trim(),
        reason: reason.trim(),
        scope_filter: scopeFilter ? JSON.parse(JSON.stringify(scopeFilter)) : undefined,
        created_by: auth.user!.staff_id,
        status: "ACTIVE",
      },
    });

    // Link existing compliance records matching the scope filter to this hold
    const where: any = {};
    if (scopeFilter) {
      if (scopeFilter.eventTypes && Array.isArray(scopeFilter.eventTypes) && scopeFilter.eventTypes.length > 0) {
        where.event_type = { in: scopeFilter.eventTypes };
      }
      if (scopeFilter.actorUserIds && Array.isArray(scopeFilter.actorUserIds) && scopeFilter.actorUserIds.length > 0) {
        where.actor_user_id = { in: scopeFilter.actorUserIds };
      }
      if (scopeFilter.targetIds && Array.isArray(scopeFilter.targetIds) && scopeFilter.targetIds.length > 0) {
        where.target_id = { in: scopeFilter.targetIds };
      }
      if (scopeFilter.dateFrom || scopeFilter.dateTo) {
        where.event_time_utc = {};
        if (scopeFilter.dateFrom) where.event_time_utc.gte = new Date(scopeFilter.dateFrom);
        if (scopeFilter.dateTo) where.event_time_utc.lte = new Date(scopeFilter.dateTo);
      }
    }

    const matchingLogs = await prisma.complianceLog.findMany({
      where,
      select: { id: true },
    });

    if (matchingLogs.length > 0) {
      await prisma.complianceHoldLog.createMany({
        data: matchingLogs.map((log) => ({
          hold_id: hold.hold_id,
          log_id: log.id,
        })),
        skipDuplicates: true,
      });
    }

    await logComplianceAccess({
      actorUserId: auth.user!.staff_id,
      actorRole: auth.user!.role,
      action: "CREATE_COMPLIANCE_HOLD",
      resourceId: hold.hold_id,
      reason: reason.trim(),
      sourceIp: req.headers.get("x-forwarded-for") || "127.0.0.1",
      userAgent: req.headers.get("user-agent"),
      status: "SUCCESS",
      details: {
        holdName: hold.name,
        linkedRecordsCount: matchingLogs.length,
        scopeFilter,
      },
    });

    return NextResponse.json({ hold, linkedRecords: matchingLogs.length }, { status: 201 });
  } catch (error: any) {
    console.error("Error creating compliance hold:", error);
    return NextResponse.json({ error: "Failed to create compliance hold" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const auth = await requireOwnerAuth(req, "RELEASE_COMPLIANCE_HOLD");
  if (!auth.isOwner) {
    return auth.errorResponse!;
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { holdId, releaseReason } = body;

  if (!holdId) {
    return NextResponse.json({ error: "Hold ID is required" }, { status: 400 });
  }

  if (!releaseReason || typeof releaseReason !== "string" || releaseReason.trim().length < 5) {
    return NextResponse.json(
      { error: "A release justification (at least 5 characters) is required to release a hold" },
      { status: 400 }
    );
  }

  try {
    const existingHold = await prisma.complianceHold.findUnique({
      where: { hold_id: holdId },
    });

    if (!existingHold) {
      return NextResponse.json({ error: "Hold not found" }, { status: 404 });
    }

    if (existingHold.status === "RELEASED") {
      return NextResponse.json({ error: "Hold is already released" }, { status: 400 });
    }

    const updatedHold = await prisma.complianceHold.update({
      where: { hold_id: holdId },
      data: {
        status: "RELEASED",
        released_at: new Date(),
        released_by: auth.user!.staff_id,
        release_reason: releaseReason.trim(),
      },
    });

    await logComplianceAccess({
      actorUserId: auth.user!.staff_id,
      actorRole: auth.user!.role,
      action: "RELEASE_COMPLIANCE_HOLD",
      resourceId: holdId,
      reason: releaseReason.trim(),
      sourceIp: req.headers.get("x-forwarded-for") || "127.0.0.1",
      userAgent: req.headers.get("user-agent"),
      status: "SUCCESS",
      details: {
        holdName: updatedHold.name,
      },
    });

    return NextResponse.json({ hold: updatedHold });
  } catch (error: any) {
    console.error("Error releasing compliance hold:", error);
    return NextResponse.json({ error: "Failed to release compliance hold" }, { status: 500 });
  }
}
