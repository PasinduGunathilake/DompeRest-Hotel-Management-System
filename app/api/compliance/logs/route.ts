import { NextResponse } from "next/server";
import { prisma, withDatabaseRetry } from "@/lib/prisma";
import { requireOwnerAuth } from "@/lib/compliance/auth";
import { logComplianceAccess } from "@/lib/compliance/logger";

export async function GET(req: Request) {
  const auth = await requireOwnerAuth(req, "SEARCH_COMPLIANCE_LOGS");
  if (!auth.isOwner) {
    return auth.errorResponse!;
  }

  const { searchParams } = new URL(req.url);

  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");
  const eventType = searchParams.get("eventType");
  const severity = searchParams.get("severity");
  const actorUserId = searchParams.get("actorUserId");
  const targetType = searchParams.get("targetType");
  const targetId = searchParams.get("targetId");
  const outcome = searchParams.get("outcome");
  const requestId = searchParams.get("requestId");
  const searchTerm = searchParams.get("searchTerm");
  const holdId = searchParams.get("holdId");

  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
  const pageSize = Math.min(100, Math.max(10, parseInt(searchParams.get("pageSize") || "25", 10)));
  const sortBy = searchParams.get("sortBy") || "event_time_utc";
  const sortOrder = searchParams.get("sortOrder") === "asc" ? "asc" : "desc";

  // Build filter where clause
  const where: any = {};

  if (startDate || endDate) {
    where.event_time_utc = {};
    if (startDate) {
      where.event_time_utc.gte = new Date(startDate);
    }
    if (endDate) {
      where.event_time_utc.lte = new Date(endDate);
    }
  }

  if (eventType) {
    where.event_type = { contains: eventType, mode: "insensitive" };
  }

  if (severity) {
    where.severity = severity;
  }

  if (actorUserId) {
    where.actor_user_id = { contains: actorUserId, mode: "insensitive" };
  }

  if (targetType) {
    where.target_type = { contains: targetType, mode: "insensitive" };
  }

  if (targetId) {
    where.target_id = { contains: targetId, mode: "insensitive" };
  }

  if (outcome) {
    where.outcome = outcome;
  }

  if (requestId) {
    where.request_id = { contains: requestId, mode: "insensitive" };
  }

  if (searchTerm) {
    where.OR = [
      { action: { contains: searchTerm, mode: "insensitive" } },
      { reason: { contains: searchTerm, mode: "insensitive" } },
      { event_type: { contains: searchTerm, mode: "insensitive" } },
      { actor_user_id: { contains: searchTerm, mode: "insensitive" } },
      { target_id: { contains: searchTerm, mode: "insensitive" } },
    ];
  }

  if (holdId) {
    where.holds = {
      some: {
        hold_id: holdId,
      },
    };
  }

  try {
    const [total, logs] = await withDatabaseRetry(() =>
      Promise.all([
        prisma.complianceLog.count({ where }),
        prisma.complianceLog.findMany({
          where,
          skip: (page - 1) * pageSize,
          take: pageSize,
          orderBy: { [sortBy]: sortOrder },
          include: {
            holds: {
              include: {
                hold: {
                  select: {
                    hold_id: true,
                    name: true,
                    status: true,
                  },
                },
              },
            },
          },
        }),
      ])
    );

    // Record owner search action in separate access audit trail
    await logComplianceAccess({
      actorUserId: auth.user!.staff_id,
      actorRole: auth.user!.role,
      action: "SEARCH_COMPLIANCE_LOGS",
      queryParams: Object.fromEntries(searchParams.entries()),
      sourceIp: req.headers.get("x-forwarded-for") || "127.0.0.1",
      userAgent: req.headers.get("user-agent"),
      status: "SUCCESS",
      details: { resultCount: logs.length, totalMatched: total, page, pageSize },
    });

    return NextResponse.json(
      {
        logs,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize),
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error: any) {
    console.error("Error querying compliance logs:", error);
    return NextResponse.json(
      { error: "Failed to retrieve compliance records" },
      { status: 500 }
    );
  }
}
