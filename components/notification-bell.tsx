"use client";

import { useEffect, useState, useRef } from "react";
import { Bell, Check, Info, AlertTriangle } from "lucide-react";
import Link from "next/link";

interface Notification {
  notif_id: string;
  title: string;
  message: string;
  type: string;
  link: string | null;
  created_at: string;
}

export default function NotificationBell() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications/unread");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (error) {
      console.error("Error polling notifications:", error);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 8000); // 8 seconds polling

    const handleRefresh = () => fetchNotifications();
    window.addEventListener("focus", handleRefresh);
    window.addEventListener("notification-refresh", handleRefresh);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", handleRefresh);
      window.removeEventListener("notification-refresh", handleRefresh);
    };
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMarkAsRead = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const res = await fetch(`/api/notifications/${id}`, {
        method: "POST",
      });
      if (res.ok) {
        setNotifications((prev) => prev.filter((n) => n.notif_id !== id));
      }
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "URGENT_STAFF_MESSAGE":
        return <AlertTriangle className="h-4 w-4 text-rose-500 animate-pulse" />;
      case "STAFF_MESSAGE":
        return <Bell className="h-4 w-4 text-indigo-500" />;
      case "ATTENDANCE_CLOCK_IN":
      case "ROOM_READY":
        return <Info className="h-4 w-4 text-emerald-500" />;
      case "LOW_STOCK":
      case "OVERDUE":
        return <AlertTriangle className="h-4 w-4 text-amber-500" />;
      default:
        return <Bell className="h-4 w-4 text-blue-500" />;
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none"
        aria-label="View notifications"
      >
        <Bell className="h-6 w-6 text-slate-600 dark:text-slate-300" />
        {notifications.length > 0 && (
          <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-900 animate-pulse">
            {notifications.length}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2 shadow-xl ring-1 ring-black/5 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-4 py-2">
            <h3 className="font-semibold text-slate-800 dark:text-slate-100">Notifications</h3>
            {notifications.length > 0 && (
              <span className="text-xs text-rose-500 font-medium px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/30">
                {notifications.length} unread
              </span>
            )}
          </div>

          <div className="max-h-[350px] overflow-y-auto py-1">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-slate-400 dark:text-slate-600">
                <Bell className="h-8 w-8 mb-2 stroke-[1.5]" />
                <p className="text-sm">No new notifications</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.notif_id}
                  onClick={() => handleMarkAsRead(notif.notif_id)}
                  className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer transition-colors"
                >
                  <div className="mt-0.5 p-1 rounded-md bg-slate-100 dark:bg-slate-800 shrink-0">
                    {getIcon(notif.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {notif.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                      {notif.message}
                    </p>
                    {notif.link && (
                      <Link
                        href={notif.link}
                        className="inline-block text-[11px] text-blue-600 dark:text-blue-400 font-medium hover:underline mt-1"
                      >
                        View details
                      </Link>
                    )}
                    <span className="block text-[10px] text-slate-400 mt-1">
                      {new Date(notif.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <button
                    onClick={(e) => handleMarkAsRead(notif.notif_id, e)}
                    className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                    title="Mark as read"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
