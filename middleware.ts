import { hasRole } from "@/lib/roles";
import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;

    // If authenticated and trying to access login, redirect to default homepage
    if (path === "/login") {
      if (token) {
        return NextResponse.redirect(new URL(getDefaultRedirect(token.role as string), req.url));
      }
      return NextResponse.next();
    }

    // Role-based route guard
    const role = token?.role as string;

    if (path.startsWith("/system-admin") && role !== "SystemAdmin") {
      return NextResponse.redirect(new URL("/unassigned", req.url));
    }

    if (path.startsWith("/compliance")) {
      if (!hasRole(role, ["Owner"])) {
        return NextResponse.redirect(new URL("/unassigned", req.url));
      }
    }

    if (path.startsWith("/staff") || path.startsWith("/rooms") || path.startsWith("/reports")) {
      if (path === "/staff/attendance" && role === "Receptionist") {
        // Allow receptionist access to submit logs
      } else if (!hasRole(role, ["Owner"]) && role !== "Manager") {
        return NextResponse.redirect(new URL("/unassigned", req.url));
      }
    }

    if (path.startsWith("/receptionist")) {
      if (role !== "Receptionist" && !hasRole(role, ["Owner"]) && role !== "Manager") {
        return NextResponse.redirect(new URL("/unassigned", req.url));
      }
    }

    if (path.startsWith("/cleaner")) {
      if (role !== "Cleaner" && !hasRole(role, ["Owner"]) && role !== "Manager") {
        return NextResponse.redirect(new URL("/unassigned", req.url));
      }
    }

    if (path.startsWith("/kitchen")) {
      if (role !== "Cooker" && !hasRole(role, ["Owner"]) && role !== "Manager") {
        return NextResponse.redirect(new URL("/unassigned", req.url));
      }
    }

    if (path.startsWith("/inventory") || path.startsWith("/guests")) {
      if (role !== "Receptionist" && !hasRole(role, ["Owner"]) && role !== "Manager") {
        return NextResponse.redirect(new URL("/unassigned", req.url));
      }
    }

    // Note: /notices/** is accessible to all authenticated staff, which is handled by the `authorized` callback.
    // However, if they are inactive or lack a role, they might be redirected to /unassigned anyway if they hit their default portal first.

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const path = req.nextUrl.pathname;
        
        // Always authorize login page requests (so they don't get stuck in a redirect loop)
        if (path === "/login" || path.startsWith("/api/auth")) {
          return true;
        }
        
        // Require authentication for all matched routes
        return !!token;
      }
    }
  }
);

function getDefaultRedirect(role: string): string {
  switch (role) {
    case "SystemAdmin":
      return "/system-admin";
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

export const config = {
  matcher: [
    "/login",
    "/system-admin/:path*",
    "/dashboard/:path*",
    "/compliance/:path*",
    "/staff/:path*",
    "/rooms/:path*",
    "/receptionist/:path*",
    "/cleaner/:path*",
    "/kitchen/:path*",
    "/reports/:path*",
    "/inventory/:path*",
    "/guests/:path*",
    "/notices/:path*"
  ]
};

