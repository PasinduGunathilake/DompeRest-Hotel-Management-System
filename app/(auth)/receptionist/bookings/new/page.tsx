"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Calendar, User, ShieldAlert, Sparkles, DollarSign, ArrowLeft, Plus, Check } from "lucide-react";
import { toast } from "sonner";
import { newBookingSchema, quickGuestSchema, validateData } from "@/lib/validations";
import { FormFieldError } from "@/components/ui/form-error";

interface Guest {
  guest_id: string;
  name: string;
  phone: string;
  id_verified: boolean;
}

interface Room {
  room_id: string;
  room_number: string;
  room_type: string;
  floor: number;
  status: string;
  amenities: string[];
}

interface PricePreview {
  total: number;
  nights: number;
  average_nightly: number;
  itemized: { date: string; rate_name: string; price: number }[];
}

function NewBookingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedRoomId = searchParams.get("room_id");

  // App States
  const [guests, setGuests] = useState<Guest[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [guestSearch, setGuestSearch] = useState("");
  const [selectedGuest, setSelectedGuest] = useState<Guest | null>(null);

  // Date states
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");

  // Advance deposit state
  const [advanceDeposit, setAdvanceDeposit] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [referenceNumber, setReferenceNumber] = useState("");

  // Room states
  const [selectedRoomId, setSelectedRoomId] = useState("");
  const [pricePreview, setPricePreview] = useState<PricePreview | null>(null);
  const [loadingPrice, setLoadingPrice] = useState(false);

  // Quick Guest Registration Inline Form
  const [showQuickGuest, setShowQuickGuest] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");

  // Guest Directory Toggle
  const [showGuestDirectory, setShowGuestDirectory] = useState(false);
  const [directoryGuests, setDirectoryGuests] = useState<Guest[]>([]);
  const [loadingDirectory, setLoadingDirectory] = useState(false);

  // Feedback states
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [bookingErrors, setBookingErrors] = useState<Record<string, string | undefined>>({});
  const [quickGuestErrors, setQuickGuestErrors] = useState<Record<string, string | undefined>>({});

  useEffect(() => {
    fetchAvailableRooms();
    if (preselectedRoomId) {
      setSelectedRoomId(preselectedRoomId);
    }
  }, [preselectedRoomId]);

  useEffect(() => {
    if (guestSearch.trim().length > 1) {
      searchGuests();
    } else {
      setGuests([]);
    }
  }, [guestSearch]);

  // Calculate pricing preview when dates or room changes
  useEffect(() => {
    if (checkIn && checkOut && selectedRoomId) {
      calculatePricePreview();
    } else {
      setPricePreview(null);
    }
  }, [checkIn, checkOut, selectedRoomId]);

  const fetchAvailableRooms = async () => {
    try {
      const res = await fetch("/api/rooms");
      if (res.ok) {
        const data: Room[] = await res.json();
        // Only show available rooms
        setRooms(data.filter((r) => r.status === "Available"));
      }
    } catch (err) {
      console.error("Error loading rooms", err);
    }
  };

  const searchGuests = async () => {
    try {
      const res = await fetch(`/api/guests?query=${encodeURIComponent(guestSearch)}`);
      if (res.ok) {
        const data = await res.json();
        setGuests(data.guests || []);
      }
    } catch (err) {
      console.error("Error querying guests", err);
    }
  };

  const fetchGuestDirectory = async () => {
    if (directoryGuests.length > 0) return; // Already loaded
    setLoadingDirectory(true);
    try {
      const res = await fetch("/api/guests?limit=50");
      if (res.ok) {
        const data = await res.json();
        setDirectoryGuests(data.guests || []);
      }
    } catch (err) {
      console.error("Error loading guest directory", err);
    } finally {
      setLoadingDirectory(false);
    }
  };

  const calculatePricePreview = async () => {
    setLoadingPrice(true);
    setError("");
    const selectedRoom = rooms.find((r) => r.room_id === selectedRoomId);
    if (!selectedRoom) return;

    try {
      const res = await fetch("/api/rates/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          room_type: selectedRoom.room_type,
          check_in: checkIn,
          check_out: checkOut,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setPricePreview(data);
      } else {
        const errData = await res.json();
        const msg = errData.error || "Stay bounds are invalid.";
        setError(msg);
        toast.error(msg);
        setPricePreview(null);
      }
    } catch (err) {
      const msg = "Failed to resolve dynamic rate pricing preview.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoadingPrice(false);
    }
  };

  const handleQuickRegisterGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const validation = validateData(quickGuestSchema, { name: guestName, phone: guestPhone });
    if (!validation.success) {
      setQuickGuestErrors(validation.errors);
      toast.error(validation.message);
      return;
    }

    setQuickGuestErrors({});

    try {
      const res = await fetch("/api/guests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: validation.data.name,
          phone: validation.data.phone,
          id_verified: false,
        }),
      });

      if (res.ok) {
        const newGuest = await res.json();
        setSelectedGuest(newGuest);
        setGuestSearch("");
        setGuestName("");
        setGuestPhone("");
        setQuickGuestErrors({});
        setShowQuickGuest(false);
        toast.success(`Guest "${newGuest.name}" registered successfully!`);
      } else {
        const data = await res.json();
        const msg = data.error || "Failed to register guest.";
        setError(msg);
        toast.error(msg);
      }
    } catch (err) {
      toast.error("Network error registering guest.");
    }
  };

  const handleCheckIn = async () => {
    const validation = validateData(newBookingSchema, {
      guest_id: selectedGuest?.guest_id || "",
      room_id: selectedRoomId,
      check_in: checkIn,
      check_out: checkOut,
      advance_deposit: advanceDeposit ? parseFloat(advanceDeposit) : 0,
      payment_method: paymentMethod,
      reference_number: referenceNumber,
    });

    if (!validation.success) {
      setBookingErrors(validation.errors);
      toast.error(validation.message);
      setError(validation.message);
      return;
    }

    setBookingErrors({});
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guest_id: validation.data.guest_id,
          room_id: validation.data.room_id,
          check_in: validation.data.check_in,
          check_out: validation.data.check_out,
          advance_deposit: validation.data.advance_deposit,
          payment_method: validation.data.payment_method,
          reference_number: validation.data.reference_number || null,
        }),
      });

      if (res.ok) {
        setSuccess("Check-in registered successfully!");
        toast.success("Check-in registered successfully!");
        setBookingErrors({});
        setTimeout(() => {
          router.push("/receptionist");
        }, 1500);
      } else {
        const data = await res.json();
        const msg = data.error || "Check-in registration failed.";
        setError(msg);
        toast.error(msg);
      }
    } catch (err) {
      toast.error("Network error registering check-in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">New Check-In Registration</h2>
          <p className="text-slate-500 dark:text-slate-400">Establish check-in window, choose rooms, and calculate rates.</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900 p-4 rounded-xl text-red-700 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900 p-4 rounded-xl text-emerald-700 dark:text-emerald-400 text-sm flex items-center gap-2">
          <Check className="h-4 w-4" />
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Selection Forms */}
        <div className="lg:col-span-2 space-y-6">
          {/* Guest Selector */}
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-xl shadow-sm">
            <h3 className="font-semibold text-base text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
              <User className="h-5 w-5 text-blue-600" />
              1. Select Guest Profile *
            </h3>
            <FormFieldError error={bookingErrors.guest_id} className="mb-3" />

            {selectedGuest ? (
              <div className="flex items-center justify-between p-4 rounded-xl bg-blue-50/50 dark:bg-blue-950/10 border border-blue-100 dark:border-blue-950">
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-200">{selectedGuest.name}</h4>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">{selectedGuest.phone}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${selectedGuest.id_verified
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20"
                      : "bg-amber-50 text-amber-700 dark:bg-amber-950/20"
                    }`}>
                    {selectedGuest.id_verified ? "ID Verified" : "Verification Pending"}
                  </span>
                  <button
                    onClick={() => setSelectedGuest(null)}
                    className="text-xs text-rose-600 hover:underline font-semibold"
                  >
                    Change Guest
                  </button>
                </div>
              </div>
            ) : showQuickGuest ? (
              <form onSubmit={handleQuickRegisterGuest} noValidate className="space-y-4 border border-slate-100 dark:border-slate-800 p-4 rounded-xl">
                <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Quick Register Guest</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <input
                      type="text"
                      placeholder="Guest Name *"
                      value={guestName}
                      onChange={(e) => {
                        setGuestName(e.target.value);
                        if (quickGuestErrors.name) setQuickGuestErrors(prev => ({ ...prev, name: undefined }));
                      }}
                      className={`w-full px-3 py-2 border rounded-lg text-sm bg-transparent outline-none ${
                        quickGuestErrors.name ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                      }`}
                    />
                    <FormFieldError error={quickGuestErrors.name} />
                  </div>
                  <div>
                    <input
                      type="text"
                      placeholder="Phone *"
                      value={guestPhone}
                      onChange={(e) => {
                        setGuestPhone(e.target.value);
                        if (quickGuestErrors.phone) setQuickGuestErrors(prev => ({ ...prev, phone: undefined }));
                      }}
                      className={`w-full px-3 py-2 border rounded-lg text-sm bg-transparent outline-none ${
                        quickGuestErrors.phone ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                      }`}
                    />
                    <FormFieldError error={quickGuestErrors.phone} />
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setShowQuickGuest(false)}
                    className="px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-50 rounded"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs bg-blue-600 text-white rounded font-medium"
                  >
                    Register & Select
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-3">
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search existing guest by name or phone..."
                    value={guestSearch}
                    onChange={(e) => setGuestSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-transparent text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                {guests.length > 0 && (
                  <div className="border border-slate-100 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-900 max-h-40 overflow-y-auto">
                    {guests.map((g) => (
                      <div
                        key={g.guest_id}
                        onClick={() => setSelectedGuest(g)}
                        className="flex justify-between items-center p-3 hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer text-sm"
                      >
                        <span className="font-semibold">{g.name}</span>
                        <span className="font-mono text-xs text-slate-500">{g.phone}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setShowQuickGuest(true)}
                    className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Or register a new guest profile
                  </button>
                  <span className="text-slate-300 dark:text-slate-700">|</span>
                  <button
                    onClick={() => {
                      setShowGuestDirectory(!showGuestDirectory);
                      if (!showGuestDirectory) fetchGuestDirectory();
                    }}
                    className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
                  >
                    <User className="h-3.5 w-3.5" />
                    {showGuestDirectory ? "Hide Guest Directory" : "Browse Guest Directory"}
                  </button>
                </div>

                {showGuestDirectory && (
                  <div className="mt-3 border border-emerald-100 dark:border-emerald-900/30 rounded-xl overflow-hidden">
                    <div className="bg-emerald-50/50 dark:bg-emerald-950/10 px-4 py-2 border-b border-emerald-100 dark:border-emerald-900/30">
                      <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                        Registered Guests ({directoryGuests.length})
                      </span>
                    </div>
                    {loadingDirectory ? (
                      <div className="px-4 py-6 text-center text-xs text-slate-400">Loading guest directory...</div>
                    ) : directoryGuests.length === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-slate-400">No registered guests found.</div>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-900 max-h-48 overflow-y-auto">
                        {directoryGuests.map((g) => (
                          <div
                            key={g.guest_id}
                            onClick={() => {
                              setSelectedGuest(g);
                              setShowGuestDirectory(false);
                            }}
                            className="flex justify-between items-center px-4 py-2.5 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/10 cursor-pointer text-sm transition-colors"
                          >
                            <div className="flex items-center gap-2">
                              <div className="h-7 w-7 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-700 dark:text-emerald-400 text-xs font-bold">
                                {g.name.charAt(0).toUpperCase()}
                              </div>
                              <span className="font-semibold text-slate-700 dark:text-slate-200">{g.name}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs text-slate-400">{g.phone}</span>
                              {g.id_verified && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 font-semibold">✓ Verified</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Dates & Room Choice */}
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-xl shadow-sm space-y-4">
            <h3 className="font-semibold text-base text-slate-800 dark:text-slate-100 mb-2 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              2. Dates & Room Configuration
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Check-In Date *</label>
                <input
                  type="date"
                  value={checkIn}
                  onChange={(e) => {
                    setCheckIn(e.target.value);
                    if (bookingErrors.check_in) setBookingErrors(prev => ({ ...prev, check_in: undefined }));
                  }}
                  className={`w-full px-3 py-2 border rounded-lg bg-transparent outline-none text-sm ${
                    bookingErrors.check_in ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                  }`}
                  min={new Date().toISOString().split("T")[0]}
                />
                <FormFieldError error={bookingErrors.check_in} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Check-Out Date *</label>
                <input
                  type="date"
                  value={checkOut}
                  onChange={(e) => {
                    setCheckOut(e.target.value);
                    if (bookingErrors.check_out) setBookingErrors(prev => ({ ...prev, check_out: undefined }));
                  }}
                  className={`w-full px-3 py-2 border rounded-lg bg-transparent outline-none text-sm ${
                    bookingErrors.check_out ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                  }`}
                  min={checkIn || new Date().toISOString().split("T")[0]}
                />
                <FormFieldError error={bookingErrors.check_out} />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">Choose Available Room *</label>
              <FormFieldError error={bookingErrors.room_id} className="mb-2" />
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {rooms.map((room) => {
                  const isSelected = selectedRoomId === room.room_id;
                  return (
                    <div
                      key={room.room_id}
                      onClick={() => {
                        setSelectedRoomId(room.room_id);
                        if (bookingErrors.room_id) setBookingErrors(prev => ({ ...prev, room_id: undefined }));
                      }}
                      className={`border rounded-lg p-3 cursor-pointer text-left transition-colors ${isSelected
                          ? "border-blue-600 bg-blue-50/20 dark:bg-blue-950/20"
                          : bookingErrors.room_id
                          ? "border-rose-300 dark:border-rose-900 hover:bg-slate-50 dark:hover:bg-slate-900"
                          : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900"
                        }`}
                    >
                      <span className="block font-bold text-sm">Room {room.room_number}</span>
                      <span className="block text-[10px] text-slate-400">{room.room_type} • F{room.floor}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Advance Deposit Optional Input */}
            <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
              <span className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                3. Advance Deposit Collection (Optional)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 mb-1">Advance Amount (Rs.)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={advanceDeposit}
                    onChange={(e) => setAdvanceDeposit(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-lg text-xs bg-transparent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 mb-1">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-lg text-xs bg-white dark:bg-slate-950 outline-none"
                  >
                    <option value="cash">Cash</option>
                    <option value="card">Card</option>
                    <option value="qr">QR Code</option>
                    <option value="transfer">Bank Transfer</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 mb-1">Ref / Receipt No.</label>
                  <input
                    type="text"
                    placeholder="Optional reference"
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-lg text-xs bg-transparent outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pricing Summary Sidepanel */}
        <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-xl shadow-sm h-fit space-y-4">
          <h3 className="font-semibold text-base text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-emerald-600" />
            Stay Pricing Resolution
          </h3>

          {loadingPrice ? (
            <div className="py-10 text-center text-xs text-slate-400">Resolving stay rates...</div>
          ) : pricePreview ? (
            <div className="space-y-4">
              <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="text-slate-500">Duration:</span>
                <span className="font-semibold">{pricePreview.nights} Nights</span>
              </div>

              {/* Itemized night rates */}
              <div className="space-y-2 max-h-36 overflow-y-auto">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Itemized Stays</span>
                {pricePreview.itemized.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-mono">
                      {new Date(item.date).toLocaleDateString([], { month: "short", day: "numeric" })}
                    </span>
                    <span className="text-slate-400 text-[10px] truncate max-w-[120px]">{item.rate_name}</span>
                    <span className="font-semibold">Rs. {Number(item.price || 0).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-3 flex flex-col gap-1">
                <div className="flex justify-between items-center text-xs text-slate-400">
                  <span>Average Nightly:</span>
                  <span>Rs. {Number(pricePreview.average_nightly || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-lg font-bold text-slate-800 dark:text-slate-100 mt-1">
                  <span>Grand Total:</span>
                  <span className="text-emerald-600 dark:text-emerald-400">Rs. {Number(pricePreview.total || 0).toFixed(2)}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-slate-400 dark:text-slate-600 border border-dashed border-slate-100 dark:border-slate-800 rounded-lg">
              <ShieldAlert className="h-6 w-6 stroke-[1.5] mb-2" />
              <p className="text-xs text-center px-4">Fill out guest, check-in dates, and choose a room to preview pricing totals.</p>
            </div>
          )}

          <button
            onClick={handleCheckIn}
            disabled={submitting || !selectedGuest || !selectedRoomId || !pricePreview}
            className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {submitting ? "Checking In..." : "Complete Check-In"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function NewBookingPage() {
  return (
    <Suspense fallback={<div>Loading check-in workspace...</div>}>
      <NewBookingContent />
    </Suspense>
  );
}
