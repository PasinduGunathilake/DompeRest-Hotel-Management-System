"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient, useSession } from "@/lib/auth-client";
import { ShieldAlert, LogOut, ArrowLeft, RefreshCw } from "lucide-react";

export default function AccessDenied() {
  const { data: session, isPending } = useSession();
  const router = useRouter();

  const handleSignOut = () => {
    authClient.signOut({
      fetchOptions: { onSuccess: () => router.push("/login") },
    });
  };

  const getPortalLink = () => {
    if (!session || !session.user) return "/login";
    
    switch (session.user.role) {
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
        return "/login";
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 text-center font-sans">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-xl space-y-6">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-450 mx-auto">
          <ShieldAlert className="h-8 w-8" />
        </div>

        <div className="space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-slate-850 dark:text-slate-100">
            Access Denied
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Your staff account role (<span className="font-semibold">{session?.user?.role || "unknown"}</span>) does not have permission to access this page.
          </p>
        </div>

        <div className="flex flex-col gap-3 pt-4">
          {isPending ? (
            <div className="flex items-center justify-center gap-2 py-2 text-sm text-slate-500">
              <RefreshCw className="h-4 w-4 animate-spin text-blue-600" />
              <span>Verifying portal access...</span>
            </div>
          ) : (
            <>
              <Link
                href={getPortalLink()}
                className="flex items-center justify-center gap-2 w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-all"
              >
                <ArrowLeft className="h-4 w-4" />
                Return to Staff Portal
              </Link>

              <button
                onClick={handleSignOut}
                className="flex items-center justify-center gap-2 w-full py-2.5 border border-slate-200 dark:border-slate-800 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-slate-50 dark:hover:bg-slate-900/50 text-sm font-semibold transition-all"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
