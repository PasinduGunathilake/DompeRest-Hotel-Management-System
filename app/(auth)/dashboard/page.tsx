"use client";

import { roleLabel } from "@/lib/roles";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  LayoutDashboard,
  BedDouble,
  Users,
  Warehouse,
  UtensilsCrossed,
  FileText,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  Clock,
  Shield,
  Bell,
  ArrowRight,
  TrendingUp,
  Activity
} from "lucide-react";

interface AuditLog {
  log_id: string;
  action: string;
  target_type: string | null;
  created_at: string;
  staff: {
    first_name: string;
    last_name: string;
    role: string;
  };
}

interface Notification {
  notif_id: string;
  title: string;
  message: string;
  created_at: string;
}

interface Stats {
  roomStats: {
    total: number;
    available: number;
    occupied: number;
    dirty: number;
    cleaning: number;
    cleaned: number;
  };
  lowStockCount: number;
  kitchenStats: {
    placed: number;
    preparing: number;
    served: number;
  };
  presentStaffCount: number;
  recentAuditLogs: AuditLog[];
  recentNotifications: Notification[];
}

export default function AdminDashboard() {
  const { data: session } = useSession();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboardStats = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/dashboard/stats");
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      } else {
        setError("Failed to fetch operational stats.");
      }
    } catch (err) {
      setError("Network error loading dashboard statistics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  if (loading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-3">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          Gathering hotel operational statistics...
        </p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="mx-auto max-w-lg mt-12 rounded-xl border border-rose-100 dark:border-rose-950 bg-rose-50/50 dark:bg-rose-950/10 p-6 text-center">
        <AlertTriangle className="mx-auto h-12 w-12 text-rose-500 mb-3" />
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Error Loading Dashboard</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{error || "Please check connection"}</p>
        <button
          onClick={fetchDashboardStats}
          className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-gradient-to-r from-slate-900 to-indigo-950 p-6 rounded-2xl border border-slate-800 text-white shadow-xl">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            Welcome back, {session?.user?.name || "Manager"}!
          </h2>
          <p className="text-indigo-200 text-sm mt-1">
            Role: <span className="font-semibold text-white">{roleLabel(session?.user?.role || "")}</span> • Department: <span className="font-semibold text-white">{session?.user?.department}</span>
          </p>
        </div>
        <button
          onClick={fetchDashboardStats}
          className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-sm font-semibold transition-all border border-white/10"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh Stats
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Rooms Card */}
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Rooms Occupied
            </p>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-slate-800 dark:text-slate-100">
                {stats.roomStats.occupied}
              </span>
              <span className="text-xs text-slate-400">
                / {stats.roomStats.total} total
              </span>
            </div>
            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              {stats.roomStats.available} available rooms
            </p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 rounded-xl">
            <BedDouble className="h-6 w-6" />
          </div>
        </div>

        {/* Attendance Card */}
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Staff Clocked-In
            </p>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-slate-800 dark:text-slate-100">
                {stats.presentStaffCount}
              </span>
              <span className="text-xs text-slate-400">present today</span>
            </div>
            <Link
              href="/staff/attendance"
              className="text-xs text-blue-600 hover:text-blue-500 font-medium inline-flex items-center gap-1"
            >
              View clock sheets <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded-xl">
            <Users className="h-6 w-6" />
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Inventory Alerts
            </p>
            <div className="flex items-baseline gap-2">
              <span className={`text-3xl font-bold ${stats.lowStockCount > 0 ? "text-amber-600 dark:text-amber-400" : "text-slate-800 dark:text-slate-100"}`}>
                {stats.lowStockCount}
              </span>
              <span className="text-xs text-slate-400">items low in stock</span>
            </div>
            <Link
              href="/inventory"
              className="text-xs text-blue-600 hover:text-blue-500 font-medium inline-flex items-center gap-1"
            >
              Restock stock manager <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className={`p-3 rounded-xl ${stats.lowStockCount > 0 ? "bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400" : "bg-slate-50 dark:bg-slate-900/50 text-slate-400"}`}>
            <Warehouse className="h-6 w-6" />
          </div>
        </div>

        {/* Kitchen Workload */}
        <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Kitchen Orders
            </p>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-slate-800 dark:text-slate-100">
                {stats.kitchenStats.placed + stats.kitchenStats.preparing}
              </span>
              <span className="text-xs text-slate-400">active orders</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {stats.kitchenStats.preparing} preparing, {stats.kitchenStats.placed} placed
            </p>
          </div>
          <div className="p-3 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 rounded-xl">
            <UtensilsCrossed className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Operational Matrices & Feeds */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Rooms visual state */}
        <div className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 lg:col-span-1 flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <h3 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <BedDouble className="h-5 w-5 text-indigo-500" />
                Room Inventory Matrix
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Visual split of all guest rooms</p>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-emerald-700 dark:text-emerald-400">Available</span>
                  <span>{stats.roomStats.available}</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full"
                    style={{ width: `${(stats.roomStats.available / (stats.roomStats.total || 1)) * 100}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-blue-700 dark:text-blue-400">Occupied</span>
                  <span>{stats.roomStats.occupied}</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-blue-500 h-full rounded-full"
                    style={{ width: `${(stats.roomStats.occupied / (stats.roomStats.total || 1)) * 100}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-rose-700 dark:text-rose-400">Dirty</span>
                  <span>{stats.roomStats.dirty}</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-rose-500 h-full rounded-full"
                    style={{ width: `${(stats.roomStats.dirty / (stats.roomStats.total || 1)) * 100}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-amber-700 dark:text-amber-400">Cleaning / Cleaned</span>
                  <span>{stats.roomStats.cleaning + stats.roomStats.cleaned}</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-amber-500 h-full rounded-full"
                    style={{ width: `${((stats.roomStats.cleaning + stats.roomStats.cleaned) / (stats.roomStats.total || 1)) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 dark:border-slate-900 mt-6 flex justify-between items-center text-xs">
            <span className="text-slate-500 dark:text-slate-400">Overall Occupancy:</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">
              {Math.round((stats.roomStats.occupied / (stats.roomStats.total || 1)) * 100)}%
            </span>
          </div>
        </div>

        {/* Recent Audit Logs */}
        <div className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 lg:col-span-1 flex flex-col">
          <div className="mb-4">
            <h3 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <Activity className="h-5 w-5 text-indigo-500" />
              Recent Operations Logs
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Latest actions logged by staff</p>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto max-h-[250px]">
            {stats.recentAuditLogs.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">No operations logged today.</p>
            ) : (
              stats.recentAuditLogs.map((log) => (
                <div key={log.log_id} className="text-xs p-2.5 rounded-xl border border-slate-100 dark:border-slate-900 bg-slate-50/50 dark:bg-slate-950/20">
                  <div className="flex justify-between font-semibold">
                    <span className="text-slate-700 dark:text-slate-300">
                      {log.staff.first_name} ({log.staff.role})
                    </span>
                    <span className="text-slate-400 font-normal">
                      {new Date(log.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  <p className="text-slate-500 dark:text-slate-400 mt-1">
                    Action: <span className="font-medium text-slate-800 dark:text-slate-200">{log.action}</span>
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* System Announcements & Alerts */}
        <div className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 lg:col-span-1 flex flex-col">
          <div className="mb-4">
            <h3 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <Bell className="h-5 w-5 text-indigo-500" />
              Global Bulletins & Alerts
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Most recent bulletins and alerts</p>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto max-h-[250px]">
            {stats.recentNotifications.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">No notifications broadcasted.</p>
            ) : (
              stats.recentNotifications.map((notif) => (
                <div key={notif.notif_id} className="text-xs p-2.5 rounded-xl border border-slate-100 dark:border-slate-900 bg-slate-50/50 dark:bg-slate-950/20">
                  <div className="flex justify-between font-semibold">
                    <span className="text-slate-700 dark:text-slate-300 truncate max-w-[150px]">
                      {notif.title}
                    </span>
                    <span className="text-slate-400 font-normal">
                      {new Date(notif.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  <p className="text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                    {notif.message}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Quick Navigation Panel */}
      <div className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6">
        <h3 className="font-bold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
          <Shield className="h-5 w-5 text-indigo-500" />
          Management Core Services
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Link
            href="/staff"
            className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-500 hover:bg-blue-50/20 dark:hover:bg-blue-950/10 transition-all group"
          >
            <Users className="h-5 w-5 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform" />
            <div className="text-left">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Staff Management</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">Directory & Add users</p>
            </div>
          </Link>

          <Link
            href="/reports"
            className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 hover:bg-emerald-50/20 dark:hover:bg-emerald-950/10 transition-all group"
          >
            <FileText className="h-5 w-5 text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform" />
            <div className="text-left">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Financial Reports</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">Occupancy & Revenue</p>
            </div>
          </Link>

          <Link
            href="/inventory"
            className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-amber-500 hover:bg-amber-50/20 dark:hover:bg-amber-950/10 transition-all group"
          >
            <Warehouse className="h-5 w-5 text-amber-600 dark:text-amber-400 group-hover:scale-110 transition-transform" />
            <div className="text-left">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Inventory Stock</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">Suppliers & Quantities</p>
            </div>
          </Link>

          <Link
            href="/rooms"
            className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-purple-500 hover:bg-purple-50/20 dark:hover:bg-purple-950/10 transition-all group"
          >
            <BedDouble className="h-5 w-5 text-purple-600 dark:text-purple-400 group-hover:scale-110 transition-transform" />
            <div className="text-left">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Room Statuses</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">Rates & Floor grids</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
