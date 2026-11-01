import { getServerSession } from "next-auth/next";
import { NextResponse } from "next/server";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { hasRole } from "@/lib/roles";
// @ts-ignore
import { Role } from "@prisma/client";

export async function requireRole(allowedRoles: (Role | string)[]) {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    return {
      session: null,
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const userRole = session.user.role;

  if (!hasRole(userRole, allowedRoles)) {
    return {
      session: null,
      error: NextResponse.json(
        { error: "Forbidden: Insufficient privileges" },
        { status: 403 }
      ),
    };
  }

  return { session, error: null };
}
