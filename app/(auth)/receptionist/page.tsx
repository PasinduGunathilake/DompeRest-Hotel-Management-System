"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Filter, Bed, Sparkles, AlertCircle, ShoppingCart, LogOut, CheckCircle2, MoreVertical, ArrowRightLeft, X } from "lucide-react";
import { toast } from "sonner";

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
    } catch (err) {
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
    setOpenDropdownId(null);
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
      toast.error("Network error marking task urgent.");
    }
  };

  const handleOpenTransferModal = (room: Room, booking: Booking) => {
    setOpenDropdownId(null);
    setTransferBookingId(booking.booking_id);
    setTransferCurrentRoomNumber(room.room_number);
    setTransferGuestName(booking.guest.name);
    setTransferNewRoomId("");
    setTransferReason("");
    setTransferModalOpen(true);
  };

  const handleExecuteTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferBookingId || !transferNewRoomId) {
      toast.error("Please select a new target room.");
      return;
    }

    setTransferSubmitting(true);
    setError("");
    setSuccessMsg("");

    try {
      const res = await fetch(`/api/bookings/${transferBookingId}/transfer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          new_room_id: transferNewRoomId,
          reason: transferReason.trim() || undefined,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const msg = data.message || "Room transfer processed successfully!";
        setSuccessMsg(msg);
        toast.success(msg);
        setTransferModalOpen(false);
        fetchRoomsData();
      } else {
        const errData = await res.json();
        const msg = errData.error || "Room transfer failed.";
        setError(msg);
        toast.error(msg);
      }
    } catch (err) {
      toast.error("Network error processing room transfer.");
    } finally {
      setTransferSubmitting(false);
    }
  };

  // Filter logic
  const filteredRooms = rooms.filter((room) => {
    const matchesSearch = room.room_number.includes(searchQuery);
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
      else if (room.status === "Cleaned") acc.cleaned++;
      else acc.other++;
      return acc;
    },
    { total: 0, available: 0, occupied: 0, dirty: 0, cleaned: 0, other: 0 }
  );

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
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-850 dark:text-slate-100">Reception Dashboard</h2>
          <p className="text-slate-500 dark:text-slate-400">Real-time room status grid, check-ins, and guest management portal.</p>
        </div>

        {/* Quick status summary */}
        <div className="flex flex-wrap items-center gap-3">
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

          <Link
            href="/receptionist/billing"
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm inline-flex items-center gap-1.5"
          >
            Billing History
          </Link>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900 p-4 rounded-xl text-red-700 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900 p-4 rounded-xl text-emerald-700 dark:text-emerald-400 text-sm flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          {successMsg}
        </div>
      )}

      {/* Filter and search bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm">
        <div className="relative w-full lg:max-w-xs xl:max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search room number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-transparent text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full lg:w-auto">
          {/* Floor filter */}
          <select
            value={selectedFloor}
            onChange={(e) => setSelectedFloor(e.target.value)}
            className="w-full lg:w-auto px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-950 text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="all">All Floors</option>
            <option value="1">1st Floor</option>
            <option value="2">2nd Floor</option>
          </select>

          {/* Status filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full lg:w-auto px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-950 text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="Available">Available</option>
            <option value="Occupied">Occupied</option>
            <option value="Dirty">Dirty</option>
            <option value="Cleaning_In_Progress">Cleaning</option>
            <option value="Cleaned">Cleaned</option>
          </select>

          {/* Type filter */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="w-full lg:w-auto px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-950 text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="all">All Types</option>
            <option value="Standard">Standard</option>
            <option value="Deluxe">Deluxe</option>
            <option value="Suite">Suite</option>
          </select>
        </div>
      </div>

      {/* Room Grid */}
      {loading ? (
        <div className="flex justify-center items-center py-20 text-slate-400">Loading room grid...</div>
      ) : filteredRooms.length === 0 ? (
        <div className="flex justify-center items-center py-20 text-slate-400">No rooms match filter criteria.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredRooms.map((room) => {
            const activeBooking = room.bookings?.find((b) => b.status === "Checked_In");
            const reservedBooking = room.bookings?.find((b) => b.status === "Reserved");

            const todayMs = new Date().setHours(0, 0, 0, 0);
            const isReservedDueToday = reservedBooking
              ? new Date(reservedBooking.check_in).setHours(0, 0, 0, 0) <= todayMs
              : false;

            const dropdownId = `dropdown-${room.room_id}`;
            const isDropdownOpen = openDropdownId === dropdownId;

            return (
              <div
                key={room.room_id}
                className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm relative flex flex-col justify-between hover:shadow-md transition-shadow min-h-48"
              >
                {/* Header */}
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
                      Room {room.room_number}
                    </span>
                    <span className="block text-[10px] text-slate-400 font-semibold mt-0.5">
                      {room.room_type} • Floor {room.floor}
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
                      <div className="absolute right-0 mt-1 w-48 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-lg ring-1 ring-black/5 z-20 p-1 py-1">
                        {reservedBooking && isReservedDueToday && (room.status === "Available" || room.status === "Cleaned") && (
                          <button
                            onClick={() => handleExecuteCheckIn(reservedBooking.booking_id)}
                            className="flex items-center gap-2 w-full px-2.5 py-2 text-xs font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/20 rounded-md text-left"
                          >
                            <Bed className="h-3.5 w-3.5" />
                            Check In Reserved Guest
                          </button>
                        )}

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
                                  const msg = `Room ${room.room_number} marked as Available and ready for check-in!`;
                                  setSuccessMsg(msg);
                                  toast.success(msg);
                                  fetchRoomsData();
                                } else {
                                  const err = await res.json();
                                  const msg = err.error || "Failed to update room status";
                                  setError(msg);
                                  toast.error(msg);
                                }
                              } catch (err) {
                                toast.error("Network error updating room status");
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

                {/* Body Content */}
                <div className="flex-1 flex flex-col justify-end mt-2 space-y-2">
                  {room.status === "Occupied" && activeBooking ? (
                    <div>
                      <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider leading-none">Checked-In Guest</p>
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-0.5 truncate">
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
                              const msg = `Room ${room.room_number} marked as Available and ready for check-in!`;
                              setSuccessMsg(msg);
                              toast.success(msg);
                              fetchRoomsData();
                            } else {
                              const err = await res.json();
                              const msg = err.error || "Failed to update room status";
                              setError(msg);
                              toast.error(msg);
                            }
                          } catch (err) {
                            toast.error("Network error updating room status");
                          }
                        }}
                        className="w-full mt-1 px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 shadow-sm transition-colors cursor-pointer"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Inspect & Release
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-400 italic">
                      {room.status === "Available" && "Empty Room"}
                      {room.status === "Dirty" && "Awaiting Cleaning"}
                      {room.status === "Cleaning_In_Progress" && "Cleaner Assisting..."}
                    </div>
                  )}

                  {/* Reserved Booking Banner & Check-In Action Button */}
                  {reservedBooking && (
                    <div className="p-2 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-lg space-y-1">
                      <div className="flex justify-between items-center text-[10px]">
                        <span className="font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wider">
                          Reserved {isReservedDueToday ? "(Due Today)" : ""}
                        </span>
                        <span className="font-mono text-slate-500">
                          {new Date(reservedBooking.check_in).toLocaleDateString([], { month: "short", day: "numeric" })}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                        {reservedBooking.guest.name}
                      </p>

                      {isReservedDueToday && (room.status === "Available" || room.status === "Cleaned") && (
                        <button
                          onClick={() => handleExecuteCheckIn(reservedBooking.booking_id)}
                          className="w-full mt-1 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-[11px] font-bold flex items-center justify-center gap-1 shadow-sm transition-colors cursor-pointer"
                        >
                          <Bed className="h-3 w-3" />
                          Check In Guest
                        </button>
                      )}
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
                <div className="p-2 bg-indigo-50 dark:bg-indigo-950/30 rounded-lg border border-indigo-100 dark:border-indigo-900 text-indigo-600">
                  <ArrowRightLeft className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-850 dark:text-slate-100 text-base">Transfer Room</h3>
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

            <form onSubmit={handleExecuteTransfer} className="space-y-4">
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
                  onChange={(e) => setTransferNewRoomId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-950 text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                  required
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
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Transfer Reason (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Guest request, maintenance, room upgrade"
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl text-xs bg-transparent outline-none focus:ring-2 focus:ring-indigo-500"
                />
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
