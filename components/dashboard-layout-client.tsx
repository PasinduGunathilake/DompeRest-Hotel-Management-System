"use client";

import { tracksAttendance, roleLabel } from "@/lib/roles";

import { useState } from "react";
import Sidebar from "./sidebar";
import NotificationBell from "./notification-bell";
import { Clock, Menu, X } from "lucide-react";
import { Toaster } from "sonner";

interface DashboardLayoutClientProps {
  user: {
    name: string;
    role: string;
    department: string;
  };
  clockInTime: string | null;
  initials: string;
  children: React.ReactNode;
}

export default function DashboardLayoutClient({
  user,
  clockInTime,
  initials,
  children,
}: DashboardLayoutClientProps) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100">
      <Toaster position="top-right" richColors closeButton />
      {/* Mobile Backdrop Overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden transition-opacity duration-300"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <Sidebar
        user={user}
        isMobileOpen={isMobileOpen}
        setIsMobileOpen={setIsMobileOpen}
      />

      {/* Main Workspace Column */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <header className="flex h-16 items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 sm:px-6 shrink-0 shadow-sm">
          <div className="flex items-center gap-3">
            {/* Hamburger menu button for mobile */}
            <button
              onClick={() => setIsMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 focus:outline-none"
              aria-label="Toggle Sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-semibold text-base sm:text-lg text-slate-850 dark:text-slate-200 truncate">
              {user.role === "SystemAdmin" ? "System Administrator Portal" : "Staff Portal"}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {/* Clock-In / Attendance Widget */}
            {tracksAttendance(user.role) && (
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-emerald-100 dark:border-emerald-950/50 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 text-[10px] sm:text-xs font-semibold max-w-[150px] sm:max-w-none truncate">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {clockInTime ? (
                    <>
                      <span className="hidden sm:inline">Clocked in at </span>
                      {clockInTime}
                    </>
                  ) : (
                    <>
                      <span className="hidden sm:inline">No Attendance </span>
                      Clocked
                    </>
                  )}
                </span>
              </div>
            )}

            {/* Notification Bell */}
            <NotificationBell />

            {/* User Profile Info */}
            <div className="flex items-center gap-2 border-l border-slate-200 dark:border-slate-850 pl-2 sm:pl-4">
              <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200 font-bold text-xs sm:text-sm">
                {initials}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-semibold leading-none">{user.name}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-none">
                  {roleLabel(user.role)}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Content Viewport */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50 dark:bg-slate-900/40">
          {children}
        </main>
      </div>
    </div>
  );
}
