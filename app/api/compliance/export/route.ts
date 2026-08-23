import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwnerAuth } from "@/lib/compliance/auth";
import { sanitizeCsvField, computeSha256, redactSensitiveData } from "@/lib/compliance/sanitizer";
import { logComplianceAccess } from "@/lib/compliance/logger";

const MAX_EXPORT_LIMIT = 20000;

export async function POST(req: Request) {
  const auth = await requireOwnerAuth(req, "EXPORT_COMPLIANCE_LOGS");
  if (!auth.isOwner) {
    return auth.errorResponse!;
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { format = "csv", reason, filters = {}, maxRecords = 5000 } = body;

  if (!reason || typeof reason !== "string" || reason.trim().length < 5) {
    return NextResponse.json(
      { error: "A valid, descriptive business reason (at least 5 characters) is mandatory for compliance log export." },
      { status: 400 }
    );
  }

  const limit = Math.min(MAX_EXPORT_LIMIT, Math.max(1, parseInt(maxRecords, 10) || 5000));

  // Build filter where clause
  const where: any = {};

  if (filters.startDate || filters.endDate) {
    where.event_time_utc = {};
    if (filters.startDate) {
      where.event_time_utc.gte = new Date(filters.startDate);
    }
    if (filters.endDate) {
      where.event_time_utc.lte = new Date(filters.endDate);
    }
  }

  if (filters.eventType) {
    where.event_type = { contains: filters.eventType, mode: "insensitive" };
  }

  if (filters.severity) {
    where.severity = filters.severity;
  }

  if (filters.actorUserId) {
    where.actor_user_id = { contains: filters.actorUserId, mode: "insensitive" };
  }

  if (filters.targetType) {
    where.target_type = { contains: filters.targetType, mode: "insensitive" };
  }

  if (filters.targetId) {
    where.target_id = { contains: filters.targetId, mode: "insensitive" };
  }

  if (filters.outcome) {
    where.outcome = filters.outcome;
  }

  if (filters.searchTerm) {
    where.OR = [
      { action: { contains: filters.searchTerm, mode: "insensitive" } },
      { reason: { contains: filters.searchTerm, mode: "insensitive" } },
      { event_type: { contains: filters.searchTerm, mode: "insensitive" } },
      { actor_user_id: { contains: filters.searchTerm, mode: "insensitive" } },
    ];
  }

  try {
    const logs = await prisma.complianceLog.findMany({
      where,
      take: limit,
      orderBy: { event_time_utc: "desc" },
    });

    let exportContent = "";
    let contentType = "";
    let fileExtension = "";

    if (format.toLowerCase() === "jsonl") {
      contentType = "application/x-ndjson; charset=utf-8";
      fileExtension = "jsonl";
      const lines = logs.map((log) => JSON.stringify(redactSensitiveData(log)));
      exportContent = lines.join("\n") + "\n";
    } else {
      // CSV
      contentType = "text/csv; charset=utf-8";
      fileExtension = "csv";

      const headers = [
        "event_id",
        "event_time_utc",
        "ingested_time_utc",
        "event_type",
        "severity",
        "actor_user_id",
        "actor_role",
        "target_type",
        "target_id",
        "action",
        "outcome",
        "source_ip",
        "request_id",
        "reason",
        "before_value",
        "after_value",
      ];

      const csvRows = [headers.map(sanitizeCsvField).join(",")];

      const formatDateSafe = (d: any) => {
        if (!d) return "";
        try {
          const date = d instanceof Date ? d : new Date(d);
          return isNaN(date.getTime()) ? "" : date.toISOString();
        } catch {
          return "";
        }
      };

      for (const log of logs) {
        const sanitized = redactSensitiveData(log);
        const row = [
          sanitized.id,
          formatDateSafe(sanitized.event_time_utc),
          formatDateSafe(sanitized.ingested_time_utc),
          sanitized.event_type || "",
          sanitized.severity || "",
          sanitized.actor_user_id || "",
          sanitized.actor_role || "",
          sanitized.target_type || "",
          sanitized.target_id || "",
          sanitized.action || "",
          sanitized.outcome || "",
          sanitized.source_ip || "",
          sanitized.request_id || "",
          sanitized.reason || "",
          sanitized.before_value ? JSON.stringify(sanitized.before_value) : "",
          sanitized.after_value ? JSON.stringify(sanitized.after_value) : "",
        ];
        csvRows.push(row.map(sanitizeCsvField).join(","));
      }

      exportContent = csvRows.join("\n");
    }

    const sha256Checksum = computeSha256(exportContent);
    const timestampStr = new Date().toISOString().replace(/[:.]/g, "-");
    const fileName = `compliance_export_${timestampStr}.${fileExtension}`;

    // Record export in access audit trail with hash and reason
    await logComplianceAccess({
      actorUserId: auth.user!.staff_id,
      actorRole: auth.user!.role,
      action: "EXPORT_COMPLIANCE_LOGS",
      queryParams: { format, filters, limit },
      reason: reason.trim(),
      sourceIp: req.headers.get("x-forwarded-for") || "127.0.0.1",
      userAgent: req.headers.get("user-agent"),
      status: "SUCCESS",
      details: {
        fileName,
        recordCount: logs.length,
        sha256Checksum,
        sizeBytes: Buffer.byteLength(exportContent, "utf8"),
      },
    });

    return new NextResponse(exportContent, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "X-Compliance-Export-Hash": sha256Checksum,
        "X-Compliance-Record-Count": String(logs.length),
      },
    });
  } catch (error: any) {
    console.error("Error creating compliance export:", error);
    return NextResponse.json({ error: "Failed to generate compliance export" }, { status: 500 });
  }
}
