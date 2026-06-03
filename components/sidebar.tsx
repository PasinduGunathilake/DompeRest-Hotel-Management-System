"use client";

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
  Contact
} from "lucide-react";

interface SidebarProps {
  user: {
    name: string;
    role: string;
    department: string;
  };
}

export default function Sidebar({ user }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const pathname = usePathname();

  const getLinks = (role: string) => {
    const allLinks = [
      {
        href: "/dashboard",
        label: "Admin Dashboard",
        icon: LayoutDashboard,
        roles: ["Owner", "Manager"]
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
        label: "Notice Bulletin",
        icon: Clipboard,
        roles: ["Owner", "Manager", "Receptionist", "Cooker", "Cleaner"]
      }
    ];

    return allLinks.filter((link) => link.roles.includes(role));
  };

  const links = getLinks(user.role);

  return (
    <aside
      className={`relative flex flex-col border-r border-slate-200 dark:border-slate-800 bg-slate-900 text-slate-100 transition-all duration-300 ${
        isCollapsed ? "w-20" : "w-64"
      } shrink-0 h-screen`}
    >
      {/* Sidebar Header */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-slate-800">
        {!isCollapsed ? (
          <span className="text-lg font-bold tracking-wider text-blue-400">GRAND HMS</span>
        ) : (
          <span className="text-lg font-bold text-blue-400 mx-auto">G</span>
        )}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute -right-3 top-20 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 shadow-md hover:bg-slate-50 focus:outline-none z-10"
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
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? "bg-blue-600 text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              } ${isCollapsed ? "justify-center" : ""}`}
              title={isCollapsed ? link.label : undefined}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {!isCollapsed && <span>{link.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* User Footer Panel */}
      <div className="border-t border-slate-800 p-4">
        {!isCollapsed && (
          <div className="mb-4">
            <p className="text-sm font-semibold truncate">{user.name}</p>
            <p className="text-xs text-slate-400 truncate">{user.role} • {user.department}</p>
          </div>
        )}
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className={`flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm font-medium text-rose-400 hover:bg-rose-950/20 hover:text-rose-300 transition-colors ${
            isCollapsed ? "justify-center" : ""
          }`}
          title={isCollapsed ? "Sign Out" : undefined}
        >
          <LogOut className="h-5 w-5 shrink-0" />
          {!isCollapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
}
