import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { logAction } from "@/lib/audit";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("query") || "";

  try {
    const guests = await prisma.guest.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { phone: { contains: query } }
        ]
      },
      orderBy: { name: "asc" }
    });

    return NextResponse.json(guests);
  } catch (error) {
    console.error("Failed to query guests:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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
  } catch (error) {
    console.error("Failed to create guest:", error);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
