import { NextResponse } from "next/server";
import { prisma, withDatabaseRetry } from "@/lib/prisma";
import { requireOwnerAuth } from "@/lib/compliance/auth";
import { evaluateComplianceRetention } from "@/lib/compliance/retention";
import { DEFAULT_RETENTION_DAYS } from "@/lib/compliance/logger";

export async function GET(req: Request) {
  const auth = await requireOwnerAuth(req, "VIEW_RETENTION_STATUS");
  if (!auth.isOwner) {
    return auth.errorResponse!;
  }

  try {
    const cutoffUtc = new Date(Date.now() - DEFAULT_RETENTION_DAYS * 24 * 60 * 60 * 1000);

    const [totalRecords, activeWindowRecords, expiredCandidates, activeHoldsCount] = await withDatabaseRetry(() =>
      Promise.all([
        prisma.complianceLog.count(),
        prisma.complianceLog.count({
          where: { event_time_utc: { gte: cutoffUtc } },
        }),
        prisma.complianceLog.count({
          where: { event_time_utc: { lt: cutoffUtc } },
        }),
        prisma.complianceHold.count({
          where: { status: "ACTIVE" },
        }),
      ])
    );

    const latestAuditJob = await withDatabaseRetry(() =>
      prisma.complianceAccessAudit.findFirst({
        where: {
          action: { in: ["RETENTION_DRY_RUN", "RETENTION_PURGE_EXECUTE"] },
        },
        orderBy: { timestamp_utc: "desc" },
      })
    );

    return NextResponse.json(
      {
        policy: {
          minimumRetentionDays: DEFAULT_RETENTION_DAYS,
          timeZone: "UTC",
          immutableStorageControls: "SHA-256 Digest Chain Chaining + Compensating Controls",
        },
        counts: {
          totalComplianceRecords: totalRecords,
          recordsInRetentionWindow: activeWindowRecords,
          recordsOlderThan90Days: expiredCandidates,
          activeHoldsCount,
        },
        lastJobRun: latestAuditJob ? {
          action: latestAuditJob.action,
          timestamp: latestAuditJob.timestamp_utc,
          status: latestAuditJob.status,
          details: latestAuditJob.details,
        } : null,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error: any) {
    console.error("Error fetching retention status:", error);
    return NextResponse.json({ error: "Failed to fetch retention status" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireOwnerAuth(req, "EVALUATE_RETENTION");
  if (!auth.isOwner) {
    return auth.errorResponse!;
  }

  let body: any = {};
  try {
    body = await req.json();
  } catch {
    // Body optional
  }

  const dryRun = body.dryRun !== false; // Default to true for safety!

  try {
    const result = await evaluateComplianceRetention({
      dryRun,
      actorUserId: auth.user!.staff_id,
      actorRole: auth.user!.role,
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Error evaluating retention policy:", error);
    return NextResponse.json({ error: "Failed to evaluate retention policy" }, { status: 500 });
  }
}
