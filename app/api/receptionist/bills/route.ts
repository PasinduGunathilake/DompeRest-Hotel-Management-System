import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

export async function GET(request: Request) {
  const { session, error } = await requireRole(["Owner", "Manager", "Receptionist"]);
  if (error) return error;

  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("query")?.trim() || "";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "20", 10);

    const safePage = isNaN(page) || page < 1 ? 1 : page;
    const safeLimit = isNaN(limit) || limit < 1 ? 20 : Math.min(100, limit);
    const skip = (safePage - 1) * safeLimit;

    const whereClause: any = {};

    if (query) {
      whereClause.OR = [
        { bill_id: { contains: query, mode: "insensitive" } },
        { booking: { guest: { name: { contains: query, mode: "insensitive" } } } },
        { booking: { room: { room_number: { contains: query, mode: "insensitive" } } } },
      ];
    }

    const [totalCount, bills] = await Promise.all([
      prisma.bill.count({ where: whereClause }),
      prisma.bill.findMany({
        where: whereClause,
        include: {
          booking: {
            include: {
              guest: true,
              room: true,
              payments: {
                take: 1,
                orderBy: { paid_at: "desc" },
              },
            },
          },
        },
        orderBy: { generated_at: "desc" },
        skip,
        take: safeLimit,
      }),
    ]);

    return NextResponse.json({
      bills,
      totalCount,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(totalCount / safeLimit),
    });
  } catch (err) {
    console.error("Failed to fetch historic bills:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
