import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import DashboardLayoutClient from "@/components/dashboard-layout-client";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session || !session.user) {
    redirect("/login");
  }

  const user = session.user as {
    staff_id: string;
    name: string | null;
    role: string;
    department: string;
  };

  // Fetch today's clock-in time
  let clockInTime: string | null = null;
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const attendance = await prisma.attendance.findFirst({
      where: {
        staff_id: user.staff_id,
        date: today,
      },
    });

    if (attendance) {
      clockInTime = new Date(attendance.clock_in).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    }
  } catch (error) {
    console.error("Failed to query layout clock-in time:", error);
  }

  // Get user initials for avatar fallback
  const nameParts = user.name?.split(" ") || [];
  const initials =
    nameParts.length > 1
      ? `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase()
      : user.name?.[0]?.toUpperCase() || "U";

  return (
    <DashboardLayoutClient
      user={{
        name: user.name || "Staff Member",
        role: user.role,
        department: user.department,
      }}
      clockInTime={clockInTime}
      initials={initials}
    >
      {children}
    </DashboardLayoutClient>
  );
}
