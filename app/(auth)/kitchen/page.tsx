"use client";

import { useEffect, useState } from "react";
import { 
  ChefHat, 
  Clock, 
  CheckCircle2, 
  Play, 
  RefreshCw, 
  AlertCircle, 
  TrendingUp, 
  Calendar,
  Layers,
  Search,
  ShoppingCart
} from "lucide-react";
import Link from "next/link";

interface MenuItem {
  name: string;
  category: string;
}

interface OrderItem {
  order_item_id: string;
  quantity: number;
  price: number;
  dietary_notes?: string | null;
  menu_item: MenuItem;
}

interface Room {
  room_number: string;
}

interface Guest {
  name: string;
}

interface Booking {
  room: Room;
  guest: Guest;
}

interface FoodOrder {
  order_id: string;
  total: number | string;
  status: "placed" | "preparing" | "served" | "cancelled";
  dietary_notes?: string | null;
  placed_at: string;
  booking: Booking;
  items: OrderItem[];
}

export default function KitchenDashboard() {
  const [orders, setOrders] = useState<FoodOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState("all");

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 15000); // Poll every 15 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchOrders = async () => {
    try {
      const res = await fetch("/api/kitchen/orders");
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
        setError("");
      } else {
        setError("Failed to fetch kitchen orders.");
      }
    } catch (err) {
      setError("Network error when loading orders.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (orderId: string, nextStatus: "preparing" | "served") => {
    setUpdatingId(orderId);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/kitchen/orders", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: orderId,
          status: nextStatus,
        }),
      });

      if (res.ok) {
        setSuccess(
          nextStatus === "preparing"
            ? "Order preparation started! Raw stock deducted."
            : "Order marked as served!"
        );
        fetchOrders();
      } else {
        const data = await res.json();
        setError(data.error || "Failed to update order status.");
      }
    } catch (err) {
      setError("Network error updating order status.");
    } finally {
      setUpdatingId(null);
    }
  };

  // Helper to calculate time elapsed
  const getTimeElapsed = (placedAtStr: string) => {
    const placedAt = new Date(placedAtStr);
    const now = new Date();
    const diffMs = now.getTime() - placedAt.getTime();
    const diffMins = Math.max(0, Math.floor(diffMs / 60000));
    
    if (diffMins < 1) return "Just now";
    if (diffMins === 1) return "1 min ago";
    return `${diffMins} mins ago`;
  };

  // Filter orders by category if needed
  const getFilteredOrders = (status: FoodOrder["status"]) => {
    const list = orders.filter((o) => o.status === status);
    if (filterCategory === "all") return list;
    return list.filter((o) => 
      o.items.some((i) => i.menu_item.category.toLowerCase() === filterCategory.toLowerCase())
    );
  };

  // Columns data
  const placedOrders = getFilteredOrders("placed");
  const preparingOrders = getFilteredOrders("preparing");
  const servedOrders = getFilteredOrders("served");

  // Calculate statistics
  const totalIncomingToday = orders.length;
  const activeCount = orders.filter(o => o.status === "placed" || o.status === "preparing").length;

  return (
    <div className="space-y-6">
      {/* Top Banner Dashboard Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 to-indigo-950 p-6 rounded-2xl text-white shadow-lg border border-indigo-900/30">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-500/20 rounded-xl border border-indigo-500/30">
            <ChefHat className="h-8 w-8 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Kitchen Order Board</h2>
            <p className="text-indigo-200/70 text-sm mt-0.5">Manage live room service requests and preparation statuses.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-center">
            <span className="block text-[10px] text-indigo-200 font-medium uppercase tracking-wider">Active Orders</span>
            <span className="text-xl font-bold text-indigo-300">{activeCount}</span>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-center">
            <span className="block text-[10px] text-indigo-200 font-medium uppercase tracking-wider">Total Today</span>
            <span className="text-xl font-bold text-indigo-300">{totalIncomingToday}</span>
          </div>

          <button
            onClick={() => {
              setLoading(true);
              fetchOrders();
            }}
            disabled={loading}
            className="p-3 bg-white/10 hover:bg-white/20 border border-white/10 text-white rounded-xl transition-colors disabled:opacity-50"
            title="Refresh order board"
          >
            <RefreshCw className={`h-5 w-5 ${loading ? "animate-spin" : ""}`} />
          </button>

          <Link
            href="/kitchen/menu"
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm inline-flex items-center gap-2 border border-indigo-500/30"
          >
            <Layers className="h-4 w-4" />
            Manage Menu Catalog
          </Link>
        </div>
      </div>

      {/* Notifications / Feedback Alerts */}
      {error && (
        <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900 p-4 rounded-xl text-rose-700 dark:text-rose-400 text-sm flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900 p-4 rounded-xl text-emerald-700 dark:text-emerald-400 text-sm flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Kanban Grid Container */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Placed Column */}
        <div className="flex flex-col min-h-[500px]">
          <div className="flex items-center justify-between bg-blue-50/50 dark:bg-blue-950/10 border border-blue-100/50 dark:border-blue-900/30 p-4 rounded-xl mb-4">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-blue-500"></span>
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">New Orders</h3>
            </div>
            <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-full text-xs font-bold">
              {placedOrders.length}
            </span>
          </div>

          {loading ? (
            <div className="py-20 text-center text-xs text-slate-400">Loading live grid...</div>
          ) : placedOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-950/20 rounded-2xl flex-1">
              <ShoppingCart className="h-6 w-6 text-slate-300 mb-2" />
              <p className="text-xs">No pending orders</p>
            </div>
          ) : (
            <div className="space-y-4 flex-1">
              {placedOrders.map((order) => (
                <div
                  key={order.order_id}
                  className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm hover:shadow-md transition-shadow relative space-y-4"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xl font-bold tracking-tight text-slate-850 dark:text-slate-50">
                        Room {order.booking.room.room_number}
                      </span>
                      <span className="block text-[10px] text-slate-400 font-semibold mt-0.5">
                        Guest: {order.booking.guest.name}
                      </span>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-xs font-bold text-slate-500">Rs. {Number(order.total || 0).toFixed(2)}</span>
                      <span className="inline-flex items-center gap-1 text-[10px] text-amber-500 font-semibold">
                        <Clock className="h-3 w-3" />
                        {getTimeElapsed(order.placed_at)}
                      </span>
                    </div>
                  </div>

                  {/* Dietary Notes Warning Badge */}
                  {order.dietary_notes && (
                    <div className="p-2.5 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-xl flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                      <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                      <div>
                        <span className="font-bold uppercase tracking-wider text-[10px] block text-amber-600 dark:text-amber-400">
                          Dietary Notes / Instructions:
                        </span>
                        <span className="font-semibold">{order.dietary_notes}</span>
                      </div>
                    </div>
                  )}

                  {/* Items list */}
                  <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2">
                    {order.items.map((i) => (
                      <div key={i.order_item_id} className="flex justify-between items-center text-xs">
                        <span className="text-slate-700 dark:text-slate-300 font-semibold">
                          {i.menu_item.name}
                        </span>
                        <span className="text-slate-500 font-mono">
                          x{i.quantity}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Action Controls */}
                  <button
                    onClick={() => handleUpdateStatus(order.order_id, "preparing")}
                    disabled={updatingId === order.order_id}
                    className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-sm disabled:opacity-50"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Begin Preparation
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Preparing Column */}
        <div className="flex flex-col min-h-[500px]">
          <div className="flex items-center justify-between bg-amber-50/50 dark:bg-amber-950/10 border border-amber-100/50 dark:border-amber-900/30 p-4 rounded-xl mb-4">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse"></span>
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Preparing</h3>
            </div>
            <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded-full text-xs font-bold">
              {preparingOrders.length}
            </span>
          </div>

          {loading ? (
            <div className="py-20 text-center text-xs text-slate-400">Loading live grid...</div>
          ) : preparingOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-950/20 rounded-2xl flex-1">
              <ChefHat className="h-6 w-6 text-slate-300 mb-2" />
              <p className="text-xs">No orders in preparation</p>
            </div>
          ) : (
            <div className="space-y-4 flex-1">
              {preparingOrders.map((order) => (
                <div
                  key={order.order_id}
                  className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm hover:shadow-md transition-shadow relative space-y-4"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xl font-bold tracking-tight text-slate-850 dark:text-slate-50">
                        Room {order.booking.room.room_number}
                      </span>
                      <span className="block text-[10px] text-slate-400 font-semibold mt-0.5">
                        Guest: {order.booking.guest.name}
                      </span>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-xs font-bold text-slate-500">Rs. {Number(order.total || 0).toFixed(2)}</span>
                      <span className="inline-flex items-center gap-1 text-[10px] text-amber-500 font-semibold">
                        <Clock className="h-3 w-3" />
                        {getTimeElapsed(order.placed_at)}
                      </span>
                    </div>
                  </div>

                  {/* Dietary Notes Warning Badge */}
                  {order.dietary_notes && (
                    <div className="p-2.5 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-xl flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                      <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                      <div>
                        <span className="font-bold uppercase tracking-wider text-[10px] block text-amber-600 dark:text-amber-400">
                          Dietary Notes / Instructions:
                        </span>
                        <span className="font-semibold">{order.dietary_notes}</span>
                      </div>
                    </div>
                  )}

                  {/* Items list */}
                  <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2">
                    {order.items.map((i) => (
                      <div key={i.order_item_id} className="flex justify-between items-center text-xs">
                        <span className="text-slate-700 dark:text-slate-300 font-semibold">
                          {i.menu_item.name}
                        </span>
                        <span className="text-slate-500 font-mono">
                          x{i.quantity}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Action Controls */}
                  <button
                    onClick={() => handleUpdateStatus(order.order_id, "served")}
                    disabled={updatingId === order.order_id}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-sm disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark as Served
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Served Today Column */}
        <div className="flex flex-col min-h-[500px]">
          <div className="flex items-center justify-between bg-emerald-50/50 dark:bg-emerald-950/10 border border-emerald-100/50 dark:border-emerald-900/30 p-4 rounded-xl mb-4">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Served Today</h3>
            </div>
            <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 rounded-full text-xs font-bold">
              {servedOrders.length}
            </span>
          </div>

          {loading ? (
            <div className="py-20 text-center text-xs text-slate-400">Loading live grid...</div>
          ) : servedOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-950/20 rounded-2xl flex-1">
              <Calendar className="h-6 w-6 text-slate-300 mb-2" />
              <p className="text-xs">No orders served today</p>
            </div>
          ) : (
            <div className="space-y-4 flex-1 max-h-[600px] overflow-y-auto pr-1">
              {servedOrders.map((order) => (
                <div
                  key={order.order_id}
                  className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm opacity-80 hover:opacity-100 transition-opacity relative space-y-4"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xl font-bold tracking-tight text-slate-850 dark:text-slate-50 line-through">
                        Room {order.booking.room.room_number}
                      </span>
                      <span className="block text-[10px] text-slate-400 font-semibold mt-0.5">
                        Guest: {order.booking.guest.name}
                      </span>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-xs font-bold text-slate-500">Rs. {Number(order.total || 0).toFixed(2)}</span>
                      <span className="inline-flex items-center gap-1 text-[10px] text-emerald-500 font-semibold">
                        <CheckCircle2 className="h-3 w-3" />
                        Served
                      </span>
                    </div>
                  </div>

                  {order.dietary_notes && (
                    <div className="p-2 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-lg text-xs text-slate-500">
                      <span className="font-semibold">Notes: {order.dietary_notes}</span>
                    </div>
                  )}

                  {/* Items list */}
                  <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2">
                    {order.items.map((i) => (
                      <div key={i.order_item_id} className="flex justify-between items-center text-xs">
                        <span className="text-slate-600 dark:text-slate-400">
                          {i.menu_item.name}
                        </span>
                        <span className="text-slate-400 font-mono">
                          x{i.quantity}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Complete Time Timestamp Footer */}
                  <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-900 pt-3 text-[10px] text-slate-400">
                    <span>Placed at:</span>
                    <span>
                      {new Date(order.placed_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
