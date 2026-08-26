import { NextResponse, type NextRequest } from "next/server";
import { getCookieCache } from "better-auth/cookies";

function getDefaultRedirect(role: string): string {
  switch (role) {
    case "Owner":
    case "Manager":
      return "/dashboard";
    case "Receptionist":
      return "/receptionist";
    case "Cleaner":
      return "/cleaner";
    case "Cooker":
      return "/kitchen";
    default:
      return "/unassigned";
  }
}

export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const cached = await getCookieCache(req);
  const role = (cached?.user as { role?: string } | undefined)?.role;

  if (path === "/login") {
    if (cached) {
      return NextResponse.redirect(new URL(getDefaultRedirect(role ?? ""), req.url));
    }
    return NextResponse.next();
  }

  if (!cached) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  if (path.startsWith("/staff") || path.startsWith("/rooms") || path.startsWith("/reports")) {
    if (path === "/staff/attendance" && role === "Receptionist") {
      // Allow receptionist access to submit logs
    } else if (role !== "Owner" && role !== "Manager") {
      return NextResponse.redirect(new URL("/unassigned", req.url));
    }
  }

  if (path.startsWith("/compliance")) {
    if (role !== "Owner") {
      return NextResponse.redirect(new URL("/unassigned", req.url));
    }
  }

  if (path.startsWith("/receptionist")) {
    if (role !== "Receptionist" && role !== "Owner" && role !== "Manager") {
      return NextResponse.redirect(new URL("/unassigned", req.url));
    }
  }

  if (path.startsWith("/cleaner")) {
    if (role !== "Cleaner" && role !== "Owner" && role !== "Manager") {
      return NextResponse.redirect(new URL("/unassigned", req.url));
    }
  }

  if (path.startsWith("/kitchen")) {
    if (role !== "Cooker" && role !== "Owner" && role !== "Manager") {
      return NextResponse.redirect(new URL("/unassigned", req.url));
    }
  }

  if (path.startsWith("/inventory")) {
    if (role !== "Receptionist" && role !== "Owner" && role !== "Manager") {
      return NextResponse.redirect(new URL("/unassigned", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/dashboard/:path*",
    "/compliance/:path*",
    "/staff/:path*",
    "/rooms/:path*",
    "/receptionist/:path*",
    "/cleaner/:path*",
    "/kitchen/:path*",
    "/reports/:path*",
    "/inventory/:path*",
    "/notices/:path*",
  ],
};
