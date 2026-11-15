"use client";

import { hasRole, roleLabel } from "@/lib/roles";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  Users,
  BedDouble,
  FileText,
  Warehouse,
  ClipboardList,
  UtensilsCrossed,
  Sparkles,
  Clipboard,
  LogOut,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  Contact,
  ShieldAlert,
  MessageSquare,
  X
} from "lucide-react";

interface SidebarProps {
  user: {
    name: string;
    role: string;
    department: string;
  };
  isMobileOpen: boolean;
  setIsMobileOpen: (open: boolean) => void;
}

export default function Sidebar({ user, isMobileOpen, setIsMobileOpen }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const pathname = usePathname();

  const getLinks = (role: string) => {
    const allLinks = [
      { href: "/system-admin", label: "System Administration", icon: ShieldAlert, roles: ["SystemAdmin"] },
      {
        href: "/dashboard",
        label: "Admin Dashboard",
        icon: LayoutDashboard,
        roles: ["Owner", "Manager"]
      },
      {
        href: "/compliance",
        label: "Compliance Logs",
        icon: ShieldAlert,
        roles: ["Owner"]
      },
      {
        href: "/receptionist",
        label: "Receptionist Desk",
        icon: BedDouble,
        roles: ["Owner", "Manager", "Receptionist"]
      },
      {
        href: "/guests",
        label: "Guest Directory",
        icon: Contact,
        roles: ["Owner", "Manager", "Receptionist"]
      },
      {
        href: "/staff",
        label: "Staff Directory",
        icon: Users,
        roles: ["Owner", "Manager"]
      },
      {
        href: "/staff/attendance",
        label: "Attendance Logs",
        icon: UserCheck,
        roles: ["Owner", "Manager", "Receptionist"]
      },
      {
        href: "/rooms",
        label: "Room Settings",
        icon: Sparkles,
        roles: ["Owner", "Manager"]
      },
      {
        href: "/inventory",
        label: "Inventory Stock",
        icon: Warehouse,
        roles: ["Owner", "Manager", "Receptionist"]
      },
      {
        href: "/kitchen",
        label: "Kitchen Board",
        icon: UtensilsCrossed,
        roles: ["Owner", "Manager", "Cooker"]
      },
      {
        href: "/cleaner",
        label: "Cleaner Tasks",
        icon: Sparkles,
        roles: ["Owner", "Manager", "Cleaner"]
      },
      {
        href: "/reports",
        label: "Reports Dashboard",
        icon: FileText,
        roles: ["Owner", "Manager"]
      },
      {
        href: "/notices",
        label: "Notices & Comms",
        icon: MessageSquare,
        roles: ["Owner", "Manager", "Receptionist", "Cooker", "Cleaner"]
      }
    ];

    return allLinks.filter((link) => hasRole(role, link.roles));
  };


  const links = getLinks(user.role);

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200 dark:border-slate-800 bg-slate-900 text-slate-100 transition-all duration-300 
        lg:static lg:translate-x-0 ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${isCollapsed ? "lg:w-20" : "lg:w-64"} w-64 h-screen shrink-0`}
    >
      {/* Sidebar Header */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-slate-800 shrink-0">
        {!isCollapsed ? (
          <span className="text-lg font-bold tracking-wider text-blue-400">DompeRest HMS</span>
        ) : (
          <span className="text-lg font-bold text-blue-400 mx-auto lg:block hidden">D</span>
        )}

        {/* Mobile Close Button */}
        <button
          onClick={() => setIsMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 focus:outline-none"
          aria-label="Close Sidebar"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Desktop Collapse Button */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute -right-3 top-20 hidden lg:flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 shadow-md hover:bg-slate-50 focus:outline-none z-10"
        >
          {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = pathname === link.href || pathname?.startsWith(link.href + "/");

          return (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setIsMobileOpen(false)} // Close sidebar on click for mobile
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? "bg-blue-600 text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              } ${isCollapsed ? "lg:justify-center" : ""}`}
              title={isCollapsed ? link.label : undefined}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className={isCollapsed ? "lg:hidden" : ""}>{link.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* User Footer Panel */}
      <div className="border-t border-slate-800 p-4 shrink-0">
        <div className={`mb-4 ${isCollapsed ? "lg:hidden" : ""}`}>
          <p className="text-sm font-semibold truncate">{user.name}</p>
          <p className="text-xs text-slate-400 truncate">{roleLabel(user.role)} • {user.department}</p>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className={`flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm font-medium text-rose-400 hover:bg-rose-950/20 hover:text-rose-300 transition-colors ${
            isCollapsed ? "lg:justify-center" : ""
          }`}
          title={isCollapsed ? "Sign Out" : undefined}
        >
          <LogOut className="h-5 w-5 shrink-0" />
          <span className={isCollapsed ? "lg:hidden" : ""}>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
