import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma, withDatabaseRetry } from "@/lib/prisma";
import { ShieldCheck, Users, Activity, LayoutDashboard } from "lucide-react";

export default async function SystemAdminPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  const account = await withDatabaseRetry(() =>
    prisma.staff.findUnique({
      where: { staff_id: session.user.staff_id },
      select: { role: true, is_active: true },
    })
  );
  if (!account?.is_active || account.role !== "SystemAdmin") redirect("/unassigned");

  const links = [
    { href: "/staff", title: "Accounts & access", description: "Create staff and administrator accounts, and manage account access.", icon: Users },
    { href: "/compliance", title: "Audit & compliance", description: "Review system activity, audit history, retention, and integrity checks.", icon: ShieldCheck },
    { href: "/dashboard", title: "Hotel operations", description: "View the hotel dashboard and manage daily operations.", icon: LayoutDashboard },
    { href: "/reports", title: "Reports & analytics", description: "Access financial reports and operational performance.", icon: Activity },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="rounded-2xl bg-slate-950 p-8 text-white">
        <ShieldCheck className="mb-4 h-10 w-10 text-blue-400" />
        <p className="text-sm font-medium text-blue-300">System Administrator</p>
        <h1 className="mt-2 text-3xl font-bold">System administration</h1>
        <p className="mt-3 text-slate-300">Welcome, {session.user.name}. Your account has full access to staff, hotel operations, reports, and audit logs.</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        {links.map(({ href, title, description, icon: Icon }) => (
          <Link key={href} href={href} className="rounded-xl border border-slate-200 bg-white p-6 transition hover:border-blue-500 dark:border-slate-800 dark:bg-slate-950">
            <Icon className="mb-4 h-6 w-6 text-blue-500" />
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
