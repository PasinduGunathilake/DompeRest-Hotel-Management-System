import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import Sidebar from "@/components/sidebar";
import NotificationBell from "@/components/notification-bell";
import { Clock, User } from "lucide-react";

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
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const attendance = await prisma.attendance.findFirst({
      where: {
        staff_id: session.user.staff_id,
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
  const nameParts = session.user.name?.split(" ") || [];
  const initials =
    nameParts.length > 1
      ? `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase()
      : session.user.name?.[0]?.toUpperCase() || "U";

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100">
      {/* Sidebar Navigation */}
      <Sidebar user={{
        name: session.user.name || "Staff Member",
        role: session.user.role,
        department: session.user.department
      }} />

      {/* Main Workspace Column */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Top Navbar */}
        <header className="flex h-16 items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-6 shrink-0 shadow-sm">
          <div className="flex items-center gap-4">
            <h1 className="font-semibold text-lg text-slate-800 dark:text-slate-200">
              Staff Portal
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {/* Clock-In / Attendance Widget */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-emerald-100 dark:border-emerald-950 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 text-xs font-semibold">
              <Clock className="h-4 w-4 shrink-0" />
              <span>
                {clockInTime ? `Clocked in at ${clockInTime}` : "No Attendance Clocked"}
              </span>
            </div>

            {/* Notification Bell */}
            <NotificationBell />

            {/* User Profile Info */}
            <div className="flex items-center gap-2 border-l border-slate-200 dark:border-slate-800 pl-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200 font-bold text-sm">
                {initials}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-semibold leading-none">{session.user.name}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-none">
                  {session.user.role}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Content Viewport */}
        <main className="flex-1 overflow-y-auto p-6 bg-slate-50 dark:bg-slate-900/40">
          {children}
        </main>
      </div>
    </div>
  );
}
