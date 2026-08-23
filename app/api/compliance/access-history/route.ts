import { NextResponse } from "next/server";
import { prisma, withDatabaseRetry } from "@/lib/prisma";
import { requireOwnerAuth } from "@/lib/compliance/auth";

export async function GET(req: Request) {
  const auth = await requireOwnerAuth(req, "VIEW_ACCESS_AUDIT_TRAIL");
  if (!auth.isOwner) {
    return auth.errorResponse!;
  }

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
  const pageSize = Math.min(100, Math.max(10, parseInt(searchParams.get("pageSize") || "30", 10)));
  const action = searchParams.get("action");
  const status = searchParams.get("status");

  const where: any = {};
  if (action) where.action = { contains: action, mode: "insensitive" };
  if (status) where.status = status;

  try {
    const [total, records] = await withDatabaseRetry(() =>
      Promise.all([
        prisma.complianceAccessAudit.count({ where }),
        prisma.complianceAccessAudit.findMany({
          where,
          skip: (page - 1) * pageSize,
          take: pageSize,
          orderBy: { timestamp_utc: "desc" },
        }),
      ])
    );

    return NextResponse.json(
      {
        records,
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
    console.error("Error retrieving compliance access audit trail:", error);
    return NextResponse.json({ error: "Failed to retrieve access audit records" }, { status: 500 });
  }
}
