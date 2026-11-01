import { hasRole } from "@/lib/roles";
import { getServerSession } from "next-auth/next";
import { NextResponse } from "next/server";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma, withDatabaseRetry } from "@/lib/prisma";

export interface OwnerSessionAuthResult {
  isOwner: boolean;
  user: {
    id: string;
    staff_id: string;
    name: string;
    email: string;
    role: string;
    department: string;
  } | null;
  errorResponse: NextResponse | null;
}

/**
 * Defense-in-depth authorization check for Owner and System Administrator routes.
 * 1. Checks NextAuth session
 * 2. Re-queries Prisma to verify the user is still active and has the Owner or SystemAdmin role.
 * 3. Records unauthorized attempts to the access audit table.
 */
export async function requireOwnerAuth(
  req?: Request,
  actionName = "UNAUTHORIZED_ATTEMPT"
): Promise<OwnerSessionAuthResult> {
  const session = await getServerSession(authOptions);

  const ip = req?.headers.get("x-forwarded-for") || req?.headers.get("x-real-ip") || "127.0.0.1";
  const userAgent = req?.headers.get("user-agent") || "unknown";

  const staffIdentifier = (session?.user as any)?.staff_id || (session?.user as any)?.id;
  const staffEmail = session?.user?.email;

  if (!session || !session.user || (!staffIdentifier && !staffEmail)) {
    // Record unauthorized anonymous probe
    try {
      await prisma.complianceAccessAudit.create({
        data: {
          actor_user_id: null,
          actor_role: null,
          action: actionName,
          query_params: req ? { url: req.url, method: req.method } : undefined,
          status: "DENIED",
          reason: "Unauthenticated request to compliance resource",
          source_ip: ip,
          user_agent: userAgent,
        },
      });
    } catch (e) {
      console.error("Failed to log unauthorized access audit:", e);
    }

    return {
      isOwner: false,
      user: null,
      errorResponse: NextResponse.json(
        { error: "Unauthorized: Authentication required" },
        { status: 401 }
      ),
    };
  }

  // Verify against the database directly for real-time validity. A warm
  // serverless instance can briefly hold a stale/closed connection, so retry
  // this idempotent lookup before failing the request.
  let staff;
  try {
    staff = await withDatabaseRetry(() =>
      prisma.staff.findFirst({
        where: {
          OR: [
            ...(staffIdentifier ? [{ staff_id: staffIdentifier }] : []),
            ...(staffEmail ? [{ email: staffEmail }] : []),
          ],
        },
        select: {
          staff_id: true,
          role: true,
          is_active: true,
          first_name: true,
          last_name: true,
          email: true,
          department: true,
        },
      })
    );
  } catch (error) {
    console.error("Failed to verify owner session against staff directory:", error);
    return {
      isOwner: false,
      user: null,
      errorResponse: NextResponse.json(
        { error: "Temporary database connectivity issue. Please retry the request." },
        { status: 503, headers: { "Retry-After": "1", "Cache-Control": "no-store" } }
      ),
    };
  }

  if (!staff || !staff.is_active || !hasRole(staff.role, ["Owner"])) {
    // Record unauthorized staff attempt
    try {
      await prisma.complianceAccessAudit.create({
        data: {
          actor_user_id: session.user.staff_id,
          actor_role: staff?.role || session.user.role || "Unknown",
          action: actionName,
          query_params: req ? { url: req.url, method: req.method } : undefined,
          status: "DENIED",
          reason: `Insufficient role (${staff?.role || session.user.role || "None"}). Owner or System Administrator role required.`,
          source_ip: ip,
          user_agent: userAgent,
        },
      });
    } catch (e) {
      console.error("Failed to log forbidden access audit:", e);
    }

    return {
      isOwner: false,
      user: null,
      errorResponse: NextResponse.json(
        { error: "Forbidden: Owner or System Administrator role required for compliance resources" },
        { status: 403 }
      ),
    };
  }

  return {
    isOwner: true,
    user: {
      id: staff.staff_id,
      staff_id: staff.staff_id,
      name: `${staff.first_name} ${staff.last_name}`,
      email: staff.email,
      role: staff.role,
      department: staff.department,
    },
    errorResponse: null,
  };
}
