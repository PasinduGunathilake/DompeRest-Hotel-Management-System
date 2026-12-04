"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Filter, Bed, Sparkles, AlertCircle, ShoppingCart, LogOut, CheckCircle2, MoreVertical, ArrowRightLeft, X, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { roomTransferSchema, validateData } from "@/lib/validations";
import { FormFieldError } from "@/components/ui/form-error";

interface Guest {
  guest_id: string;
  name: string;
  phone: string;
}

interface Booking {
  booking_id: string;
  status: string;
  check_in: string;
  check_out: string;
  guest: Guest;
}

interface Room {
  room_id: string;
  room_number: string;
  room_type: string;
  floor: number;
  status: "Available" | "Occupied" | "Dirty" | "Cleaning_In_Progress" | "Cleaned";
  amenities: string[];
  bookings: Booking[];
}

export default function ReceptionistDashboard() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFloor, setSelectedFloor] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedType, setSelectedType] = useState("all");

  // Dropdown open states
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);

  // Transfer Room Modal State
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferBookingId, setTransferBookingId] = useState("");
  const [transferCurrentRoomNumber, setTransferCurrentRoomNumber] = useState("");
  const [transferGuestName, setTransferGuestName] = useState("");
  const [transferNewRoomId, setTransferNewRoomId] = useState("");
  const [transferReason, setTransferReason] = useState("");
  const [transferSubmitting, setTransferSubmitting] = useState(false);
  const [transferErrors, setTransferErrors] = useState<Record<string, string | undefined>>({});

  useEffect(() => {
    fetchRoomsData();
  }, []);

  const fetchRoomsData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/receptionist/rooms");
      if (res.ok) {
        const data = await res.json();
        setRooms(data);
      } else {
        setError("Failed to load rooms dashboard.");
      }
    } catch {
      setError("Network error when loading room matrix.");
    } finally {
      setLoading(false);
    }
  };

  const handleExecuteCheckIn = async (bookingId: string) => {
    setOpenDropdownId(null);
    setError("");
    setSuccessMsg("");

    try {
      const res = await fetch(`/api/bookings/${bookingId}/checkin`, {
        method: "POST",
      });

      if (res.ok) {
        const data = await res.json();
        setSuccessMsg(data.message || "Guest checked in successfully!");
        fetchRoomsData();
      } else {
        const errData = await res.json();
        setError(errData.error || "Check-in transition failed.");
      }
    } catch (err) {
      setError("Network error processing check-in.");
    }
  };

  const handleMarkUrgent = async (roomId: string) => {
    setError("");
    setSuccessMsg("");

    try {
      const res = await fetch(`/api/rooms/${roomId}/urgent`, {
        method: "POST",
      });

      if (res.ok) {
        const msg = "Cleaning task marked as URGENT!";
        setSuccessMsg(msg);
        toast.success(msg);
        fetchRoomsData();
      } else {
        const data = await res.json();
        const msg = data.error || "Failed to trigger urgent cleaning.";
        setError(msg);
        toast.error(msg);
      }
    } catch (err) {
      setError("Network error marking task urgent.");
    }
  };

  const handleInspectRelease = async (roomId: string, roomNumber: string) => {
    setError("");
    setSuccessMsg("");
    try {
      const res = await fetch(`/api/rooms/${roomId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Available" }),
      });
      if (res.ok) {
        setSuccessMsg(`Room ${roomNumber} marked as Available and ready for check-in!`);
        fetchRoomsData();
      } else {
        const err = await res.json();
        setError(err.error || "Failed to update room status");
      }
    } catch {
      setError("Network error updating room status");
    }
  };

  const handleOpenTransferModal = (room: Room, booking: Booking) => {
    setTransferBookingId(booking.booking_id);
    setTransferCurrentRoomNumber(room.room_number);
    setTransferGuestName(booking.guest.name);
    setTransferNewRoomId("");
    setTransferReason("");
    setTransferErrors({});
    setTransferModalOpen(true);
  };

  const handleExecuteTransfer = async (e: React.FormEvent) => {
    e.preventDefault();

    const currentRoom = rooms.find(r => r.room_number === transferCurrentRoomNumber);
    const validation = validateData(roomTransferSchema, {
      current_room_id: currentRoom?.room_id || "current",
      new_room_id: transferNewRoomId,
      reason: transferReason,
    });

    if (!validation.success) {
      setTransferErrors(validation.errors);
      toast.error(validation.message);
      return;
    }

    setTransferErrors({});
    setTransferSubmitting(true);
    setError("");
    setSuccessMsg("");

    try {
      const res = await fetch(`/api/bookings/${transferBookingId}/transfer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          new_room_id: validation.data.new_room_id,
          reason: validation.data.reason || undefined,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const msg = data.message || "Room transfer processed successfully!";
        setSuccessMsg(msg);
        toast.success(msg);
        setTransferModalOpen(false);
        setTransferErrors({});
        fetchRoomsData();
      } else {
        const errData = await res.json();
        const msg = errData.error || "Room transfer failed.";
        setError(msg);
        toast.error(msg);
      }
    } catch (err) {
      setError("Network error processing room transfer.");
    } finally {
      setTransferSubmitting(false);
    }
  };

  // Filter logic (supports room number, guest name, and guest phone for fast access)
  const filteredRooms = rooms.filter((room) => {
    const activeBooking = room.bookings?.[0];
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      room.room_number.toLowerCase().includes(q) ||
      (activeBooking?.guest?.name && activeBooking.guest.name.toLowerCase().includes(q)) ||
      (activeBooking?.guest?.phone && activeBooking.guest.phone.includes(q));

    const matchesFloor = selectedFloor === "all" || room.floor.toString() === selectedFloor;
    const matchesStatus = selectedStatus === "all" || room.status === selectedStatus;
    const matchesType = selectedType === "all" || room.room_type === selectedType;

    return matchesSearch && matchesFloor && matchesStatus && matchesType;
  });

  // Calculate status counts
  const counts = rooms.reduce(
    (acc, room) => {
      acc.total++;
      if (room.status === "Available") acc.available++;
      else if (room.status === "Occupied") acc.occupied++;
      else if (room.status === "Dirty") acc.dirty++;
      else if (room.status === "Cleaning_In_Progress") acc.cleaning++;
      else if (room.status === "Cleaned") acc.cleaned++;
      else acc.other++;
      return acc;
    },
    { total: 0, available: 0, occupied: 0, dirty: 0, cleaning: 0, cleaned: 0, other: 0 }
  );

  const toggleStatusFilter = (status: string) => {
    setSelectedStatus((prev) => (prev === status ? "all" : status));
  };

  const hasActiveFilters =
    searchQuery !== "" || selectedFloor !== "all" || selectedStatus !== "all" || selectedType !== "all";

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedFloor("all");
    setSelectedStatus("all");
    setSelectedType("all");
  };

  const getStatusColor = (status: Room["status"]) => {
    switch (status) {
      case "Available":
        return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900";
      case "Occupied":
        return "bg-blue-50 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400 border-blue-200 dark:border-blue-900";
      case "Dirty":
        return "bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-400 border-rose-200 dark:border-rose-900";
      case "Cleaning_In_Progress":
        return "bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400 border-amber-200 dark:border-amber-900";
      case "Cleaned":
        return "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/20 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900";
      default:
        return "bg-slate-50 text-slate-700 border-slate-200";
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Fast Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-slate-100">
              Reception Desk
            </h2>
            <button
              onClick={fetchRoomsData}
              title="Refresh Room Statuses"
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className={`h-4 w-4 ${loading ? "animate-spin text-blue-500" : ""}`} />
            </button>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Live room matrix • 1-click check-ins, checkouts, and guest services
          </p>
        </div>

        {/* Quick status summary */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 w-full lg:w-auto">
          <span className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-medium text-center">
            Total: {counts.total}
          </span>
          <span className="px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-950 bg-emerald-50/50 dark:bg-emerald-950/10 text-emerald-700 dark:text-emerald-400 text-xs font-semibold text-center">
            Available: {counts.available}
          </span>
          <span className="px-3 py-1.5 rounded-lg border border-blue-200 dark:border-blue-950 bg-blue-50/50 dark:bg-blue-950/10 text-blue-700 dark:text-blue-400 text-xs font-semibold text-center">
            Occupied: {counts.occupied}
          </span>
          <span className="px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-950 bg-rose-50/50 dark:bg-rose-950/10 text-rose-700 dark:text-rose-400 text-xs font-semibold text-center">
            Dirty: {counts.dirty}
          </span>
          {counts.cleaned > 0 && (
            <span className="px-3 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-950 bg-indigo-50/50 dark:bg-indigo-950/10 text-indigo-700 dark:text-indigo-400 text-xs font-semibold text-center">
              Cleaned: {counts.cleaned}
            </span>
          )}
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900 p-4 rounded-xl text-rose-700 dark:text-rose-400 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError("")} className="text-rose-500 hover:text-rose-700">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 p-4 rounded-xl text-emerald-700 dark:text-emerald-400 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg("")} className="text-emerald-500 hover:text-emerald-700">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Fast Search & Secondary Filters Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5 rounded-xl shadow-sm">
        {/* Fast Instant Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search room #, guest name, or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-transparent text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Floor and Room Type Selectors */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 mr-1">
            <Filter className="h-3.5 w-3.5" />
            <span className="font-semibold hidden sm:inline">Filters:</span>
          </div>

          <select
            value={selectedFloor}
            onChange={(e) => setSelectedFloor(e.target.value)}
            className="px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-950 text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="all">All Floors</option>
            <option value="1">1st Floor</option>
            <option value="2">2nd Floor</option>
          </select>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-950 text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="all">All Room Types</option>
            <option value="Standard">Standard</option>
            <option value="Deluxe">Deluxe</option>
            <option value="Suite">Suite</option>
          </select>

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="px-2.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg transition-colors"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Room Grid (High-Visibility & Fast-Access Cards) */}
      {loading ? (
        <div className="flex flex-col justify-center items-center py-24 text-slate-400 space-y-2">
          <RotateCcw className="h-8 w-8 animate-spin text-blue-500" />
          <span className="text-sm font-medium">Loading room matrix...</span>
        </div>
      ) : filteredRooms.length === 0 ? (
        <div className="flex flex-col justify-center items-center py-20 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-center p-6 space-y-3">
          <div className="p-3 bg-slate-100 dark:bg-slate-900 rounded-full text-slate-400">
            <Bed className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            No rooms match your filter criteria.
          </p>
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="px-3.5 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 transition-colors"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredRooms.map((room) => {
            const activeBooking = room.bookings?.[0];
            const dropdownId = `dropdown-${room.room_id}`;
            const isDropdownOpen = openDropdownId === dropdownId;
            const isAvailable = room.status === "Available";
            const isDirty = room.status === "Dirty";
            const isCleaning = room.status === "Cleaning_In_Progress";
            const isCleaned = room.status === "Cleaned";

            return (
              <div
                key={room.room_id}
                className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm relative flex flex-col justify-between hover:shadow-md transition-shadow h-44"
              >
                {/* Header: Large Room Number & Status Badge */}
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-2xl font-black tracking-tight text-slate-900 dark:text-slate-100">
                        {room.room_number}
                      </span>
                      <span className="block text-[11px] font-semibold text-slate-400 mt-0.5">
                        Floor {room.floor} • {room.room_type}
                      </span>
                    </div>

                  {/* Actions Dropdown */}
                  <div className="relative">
                    <button
                      onClick={() => setOpenDropdownId(isDropdownOpen ? null : dropdownId)}
                      className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>

                    {isDropdownOpen && (
                      <div className="absolute right-0 mt-1 w-44 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-lg ring-1 ring-black/5 z-20 p-1 py-1">
                        {room.status === "Available" && (
                          <Link
                            href={`/receptionist/bookings/new?room_id=${room.room_id}`}
                            className="flex items-center gap-2 w-full px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950/20 rounded-md"
                          >
                            <Bed className="h-3.5 w-3.5" />
                            Register Check-in
                          </Link>
                        )}

                        {room.status === "Occupied" && activeBooking && (
                          <>
                            <Link
                              href={`/receptionist/billing/${activeBooking.booking_id}`}
                              className="flex items-center gap-2 w-full px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950/20 rounded-md"
                            >
                              <LogOut className="h-3.5 w-3.5 text-rose-500" />
                              Process Checkout
                            </Link>
                            <Link
                              href={`/receptionist/orders/new?booking_id=${activeBooking.booking_id}&room=${room.room_number}`}
                              className="flex items-center gap-2 w-full px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950/20 rounded-md"
                            >
                              <ShoppingCart className="h-3.5 w-3.5" />
                              Service Order
                            </Link>
                            <button
                              onClick={() => handleOpenTransferModal(room, activeBooking)}
                              className="flex items-center gap-2 w-full px-2.5 py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 rounded-md text-left"
                            >
                              <ArrowRightLeft className="h-3.5 w-3.5" />
                              Transfer Room
                            </button>
                          </>
                        )}

                        {room.status === "Dirty" && (
                          <button
                            onClick={() => handleMarkUrgent(room.room_id)}
                            className="flex items-center gap-2 w-full px-2.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-md text-left"
                          >
                            <AlertCircle className="h-3.5 w-3.5" />
                            Mark Urgent
                          </button>
                        )}

                        {room.status === "Cleaning_In_Progress" && (
                          <span className="block px-2.5 py-2 text-xs text-slate-400 italic">
                            Cleaning In Progress
                          </span>
                        )}

                        {room.status === "Cleaned" && (
                          <button
                            onClick={async () => {
                              setOpenDropdownId(null);
                              try {
                                const res = await fetch(`/api/rooms/${room.room_id}`, {
                                  method: "PUT",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ status: "Available" }),
                                });
                                if (res.ok) {
                                  setSuccessMsg(`Room ${room.room_number} marked as Available and ready for check-in!`);
                                  fetchRoomsData();
                                } else {
                                  const err = await res.json();
                                  setError(err.error || "Failed to update room status");
                                }
                              } catch (err) {
                                setError("Network error updating room status");
                              }
                            }}
                            className="flex items-center gap-2 w-full px-2.5 py-2 text-xs font-semibold text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 rounded-md text-left"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Inspect & Release
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Status Indicator Under Header */}
                <div className="mt-2">
                  {isAvailable ? (
                    <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>Ready for immediate guest check-in</span>
                    </div>
                  ) : isDirty ? (
                    <div className="text-xs text-rose-600 dark:text-rose-400 font-medium flex items-center gap-1.5">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>Checked out • Awaiting cleaning</span>
                    </div>
                  ) : isCleaning ? (
                    <div className="text-xs text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 shrink-0 animate-pulse" />
                      <span>Housekeeping currently underway</span>
                    </div>
                  ) : isCleaned ? (
                    <div className="text-xs text-violet-600 dark:text-violet-400 font-medium flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 shrink-0" />
                      <span>Cleaned — pending release inspection</span>
                    </div>
                  ) : null}
                </div>
              </div>

                {/* Body Content */}
                <div className="flex-1 flex flex-col justify-end mt-2">
                  {room.status === "Occupied" && activeBooking ? (
                    <div>
                      <p className="text-xs text-slate-400 font-semibold leading-none">Guest</p>
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mt-1 truncate">
                        {activeBooking.guest.name}
                      </p>
                    </div>
                  ) : room.status === "Cleaned" ? (
                    <div className="space-y-1">
                      <div className="text-xs text-indigo-600 dark:text-indigo-400 font-medium flex items-center gap-1">
                        <Sparkles className="h-3 w-3" />
                        Cleaned — Ready for inspection
                      </div>
                      <button
                        onClick={async () => {
                          try {
                            const res = await fetch(`/api/rooms/${room.room_id}`, {
                              method: "PUT",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ status: "Available" }),
                            });
                            if (res.ok) {
                              setSuccessMsg(`Room ${room.room_number} marked as Available and ready for check-in!`);
                              fetchRoomsData();
                            } else {
                              const err = await res.json();
                              setError(err.error || "Failed to update room status");
                            }
                          } catch (err) {
                            setError("Network error updating room status");
                          }
                        }}
                        className="w-full mt-1 px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 shadow-sm transition-colors"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Inspect & Release
                      </button>
                    </div>
                  ) : null}

                  {isDirty && (
                    <button
                      onClick={() => handleMarkUrgent(room.room_id)}
                      className="w-full py-2 px-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                    >
                      <AlertCircle className="h-3.5 w-3.5" />
                      <span>Request Urgent Clean</span>
                    </button>
                  )}

                  {isCleaning && (
                    <div className="w-full py-2 px-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-amber-700 dark:text-amber-400 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 animate-spin text-amber-500" />
                      <span>Cleaning in Progress</span>
                    </div>
                  )}
                </div>

                {/* Footer Badge */}
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-2 shrink-0">
                  <span
                    className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusColor(
                      room.status
                    )}`}
                  >
                    {room.status.replace(/_/g, " ")}
                  </span>

                  <span className="text-[10px] text-slate-400 font-medium">
                    {room.amenities.length} Amenities
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Room Transfer Modal */}
      {transferModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-50 dark:bg-indigo-950/30 rounded-xl border border-indigo-100 dark:border-indigo-900 text-indigo-600">
                  <ArrowRightLeft className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">Transfer Room</h3>
                  <p className="text-xs text-slate-400">Reassign guest to a different available room.</p>
                </div>
              </div>
              <button
                onClick={() => setTransferModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleExecuteTransfer} noValidate className="space-y-4">
              <div className="bg-slate-50 dark:bg-slate-900/50 p-3 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Current Room:</span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">Room {transferCurrentRoomNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Guest Name:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{transferGuestName}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Select New Available Room <span className="text-rose-500">*</span>
                </label>
                <select
                  value={transferNewRoomId}
                  onChange={(e) => {
                    setTransferNewRoomId(e.target.value);
                    if (transferErrors.new_room_id) setTransferErrors(prev => ({ ...prev, new_room_id: undefined }));
                  }}
                  className={`w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-950 text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none ${
                    transferErrors.new_room_id ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <option value="">-- Choose Target Room --</option>
                  {rooms
                    .filter((r) => r.status === "Available" || r.status === "Cleaned")
                    .map((r) => (
                      <option key={r.room_id} value={r.room_id}>
                        Room {r.room_number} ({r.room_type} • Floor {r.floor} • {r.status})
                      </option>
                    ))}
                </select>
                <FormFieldError error={transferErrors.new_room_id} />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Transfer Reason (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Guest request, maintenance, room upgrade"
                  value={transferReason}
                  onChange={(e) => {
                    setTransferReason(e.target.value);
                    if (transferErrors.reason) setTransferErrors(prev => ({ ...prev, reason: undefined }));
                  }}
                  className={`w-full px-3 py-2 border rounded-xl text-xs bg-transparent outline-none focus:ring-2 focus:ring-indigo-500 ${
                    transferErrors.reason ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                  }`}
                />
                <FormFieldError error={transferErrors.reason} />
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setTransferModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={transferSubmitting || !transferNewRoomId}
                  className="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-colors disabled:opacity-50 flex items-center gap-1.5"
                >
                  {transferSubmitting ? "Transferring..." : "Confirm Transfer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
