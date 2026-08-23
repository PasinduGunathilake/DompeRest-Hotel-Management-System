import { NextResponse } from "next/server";
import { prisma, withDatabaseRetry } from "@/lib/prisma";
import { requireOwnerAuth } from "@/lib/compliance/auth";
import { runIntegrityAudit, consolidateDailyArchive } from "@/lib/compliance/archiver";
import { logComplianceAccess } from "@/lib/compliance/logger";

export async function GET(req: Request) {
  const auth = await requireOwnerAuth(req, "VIEW_ARCHIVE_INTEGRITY");
  if (!auth.isOwner) {
    return auth.errorResponse!;
  }

  try {
    const archives = await withDatabaseRetry(() =>
      prisma.complianceDailyArchive.findMany({
        orderBy: { partition_date: "desc" },
      })
    );

    const lastVerified = archives.find((a) => a.verified_at)?.verified_at || null;
    const totalEvents = archives.reduce((sum, a) => sum + a.event_count, 0);
    const tamperedCount = archives.filter((a) => a.status === "TAMPERED").length;

    return NextResponse.json(
      {
        archives,
        summary: {
          totalArchives: archives.length,
          totalEventsArchived: totalEvents,
          tamperedCount,
          lastVerified,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error: any) {
    console.error("Error fetching archive integrity status:", error);
    return NextResponse.json({ error: "Failed to fetch archive status" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireOwnerAuth(req, "RUN_INTEGRITY_CHECK");
  if (!auth.isOwner) {
    return auth.errorResponse!;
  }

  let body: any = {};
  try {
    body = await req.json();
  } catch {
    // Body optional, default action is integrity audit
  }

  const action = body.action || "verify"; // "verify" or "consolidate"

  try {
    if (action === "consolidate") {
      const targetDate = body.targetDate ? new Date(body.targetDate) : new Date();
      const consolidationResult = await consolidateDailyArchive(targetDate);

      await logComplianceAccess({
        actorUserId: auth.user!.staff_id,
        actorRole: auth.user!.role,
        action: "CONSOLIDATE_DAILY_ARCHIVE",
        sourceIp: req.headers.get("x-forwarded-for") || "127.0.0.1",
        userAgent: req.headers.get("user-agent"),
        status: "SUCCESS",
        details: consolidationResult,
      });

      return NextResponse.json(consolidationResult);
    } else {
      // Run full cryptographic SHA-256 chain verification
      const integrityResult = await runIntegrityAudit();

      await logComplianceAccess({
        actorUserId: auth.user!.staff_id,
        actorRole: auth.user!.role,
        action: "RUN_INTEGRITY_CHECK",
        sourceIp: req.headers.get("x-forwarded-for") || "127.0.0.1",
        userAgent: req.headers.get("user-agent"),
        status: integrityResult.tamperedArchives === 0 ? "SUCCESS" : "ERROR",
        details: integrityResult,
      });

      return NextResponse.json(integrityResult);
    }
  } catch (error: any) {
    console.error("Error executing integrity action:", error);
    return NextResponse.json({ error: "Failed to execute integrity check" }, { status: 500 });
  }
}
