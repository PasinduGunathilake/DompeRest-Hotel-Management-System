import { tracksAttendance } from "@/lib/roles";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma, withDatabaseRetry } from "@/lib/prisma";
import DashboardLayoutClient from "@/components/dashboard-layout-client";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    redirect("/login");
  }

  // Fetch today's clock-in time
  let clockInTime: string | null = null;
  try {
    if (tracksAttendance(session.user.role)) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const attendance = await withDatabaseRetry(
        () =>
          prisma.attendance.findFirst({
            where: {
              staff_id: session.user.staff_id,
              date: today,
            },
          }),
        { attempts: 3, delayMs: 150 }
      );

      if (attendance) {
        clockInTime = new Date(attendance.clock_in).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
      }
    }
  } catch (error) {
    console.warn("Attendance clock-in could not be queried (using fallback):", error instanceof Error ? error.message : error);
  }

  // Get user initials for avatar fallback
  const nameParts = session.user.name?.split(" ") || [];
  const initials =
    nameParts.length > 1
      ? `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase()
      : session.user.name?.[0]?.toUpperCase() || "U";

  return (
    <DashboardLayoutClient
      user={{
        name: session.user.name || "Staff Member",
        role: session.user.role,
        department: session.user.department,
      }}
      clockInTime={clockInTime}
      initials={initials}
    >
      {children}
    </DashboardLayoutClient>
  );
}
