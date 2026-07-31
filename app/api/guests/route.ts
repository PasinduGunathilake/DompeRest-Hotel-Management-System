import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";
import { requireRole } from "@/lib/auth";

export async function GET(request: Request) {
  const { session, error } = await requireRole(["Owner", "Manager", "Receptionist"]);
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("query") || "";
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const skip = (page - 1) * limit;

  try {
    const where = query
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" as const } },
            { phone: { contains: query } },
            { email: { contains: query, mode: "insensitive" as const } },
            { id_number: { contains: query, mode: "insensitive" as const } }
          ]
        }
      : {};

    const [guests, total] = await Promise.all([
      prisma.guest.findMany({
        where,
        include: {
          bookings: {
            include: {
              room: {
                select: { room_number: true, room_type: true }
              },
              payments: {
                select: { amount: true, status: true }
              }
            },
            orderBy: { check_in: "desc" },
            take: 5
          },
          _count: {
            select: { bookings: true }
          }
        },
        orderBy: { name: "asc" },
        skip,
        take: limit
      }),
      prisma.guest.count({ where })
    ]);

    return NextResponse.json({
      guests,
      total,
      page,
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    console.error("Failed to query guests:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const { session, error } = await requireRole(["Owner", "Manager", "Receptionist"]);
  if (error) return error;

  try {
    const body = await request.json();
    const { name, phone, email, address, id_type, id_number, id_doc_url, id_verified } = body;

    if (!name || !phone) {
      return NextResponse.json({ error: "Name and Phone fields are required" }, { status: 400 });
    }

    const newGuest = await prisma.guest.create({
      data: {
        name,
        phone,
        email: email || null,
        address: address || null,
        id_type: id_type || null,
        id_number: id_number || null,
        id_doc_url: id_doc_url || null,
        id_verified: !!id_verified,
        verified_by: id_verified ? session.user.staff_id : null
      }
    });

    await logAction({
      staffId: session.user.staff_id,
      action: "CREATE_GUEST",
      targetType: "Guest",
      targetId: newGuest.guest_id,
      newValue: newGuest
    });

    return NextResponse.json(newGuest, { status: 201 });
  } catch (err) {
    console.error("Failed to create guest:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const { session, error } = await requireRole(["Owner", "Manager", "Receptionist"]);
  if (error) return error;

  try {
    const body = await request.json();
    const { guest_id, name, phone, email, address, id_type, id_number, id_verified } = body;

    if (!guest_id || !name || !phone) {
      return NextResponse.json({ error: "Guest ID, Name and Phone fields are required" }, { status: 400 });
    }

    const updatedGuest = await prisma.guest.update({
      where: { guest_id },
      data: {
        name,
        phone,
        email: email || null,
        address: address || null,
        id_type: id_type || null,
        id_number: id_number || null,
        id_verified: !!id_verified,
        verified_by: id_verified ? session.user.staff_id : null
      }
    });

    await logAction({
      staffId: session.user.staff_id,
      action: "UPDATE_GUEST",
      targetType: "Guest",
      targetId: guest_id,
      newValue: updatedGuest
    });

    return NextResponse.json(updatedGuest);
  } catch (error) {
    console.error("Failed to update guest:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
