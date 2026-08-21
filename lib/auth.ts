import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth-server";
import { Role } from "@prisma/client";

export async function getSession() {
  const result = await auth.api.getSession({ headers: await headers() });
  if (!result) return null;
  return { ...result.session, user: result.user };
}

export async function requireRole(allowedRoles: (Role | string)[]) {
  const session = await getSession();

  if (!session || !session.user) {
    return {
      session: null,
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const userRole = (session.user as { role?: string }).role;

  if (!userRole || !allowedRoles.includes(userRole as Role)) {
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
