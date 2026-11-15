"use client";

import { useEffect, useState, useRef } from "react";
import {
  Search,
  Plus,
  Filter,
  Download,
  Phone,
  Mail,
  MapPin,
  Calendar,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  X,
  User,
  Clock,
  Printer,
  Edit,
  Trash2,
  CheckCircle,
  AlertCircle,
  Loader2,
  FileSpreadsheet,
  FileText
} from "lucide-react";
import { jsPDF } from "jspdf";
import { guestDirectorySchema, validateData } from "@/lib/validations";
import { FormFieldError, getFieldStatusClass } from "@/components/ui/form-error";

interface Booking {
  booking_id: string;
  check_in: string;
  check_out: string;
  status: string;
  room: {
    room_number: string;
    room_type: string;
  };
  payments: Array<{
    amount: number | string;
    status: string;
  }>;
}

interface Guest {
  guest_id: string;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  id_type: string | null;
  id_number: string | null;
  id_doc_url: string | null;
  id_verified: boolean;
  bookings: Booking[];
  _count: {
    bookings: number;
  };
}

export default function GuestDirectory() {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [selectedGuest, setSelectedGuest] = useState<Guest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Pagination & search & filter
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "nobooking">("all");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);
  const limit = 10;

  // Export & Print States
  const [exporting, setExporting] = useState(false);
  const [printingLedger, setPrintingLedger] = useState(false);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});

  // Form states
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    nationality: "United States",
    idNumber: "",
    idType: "Passport",
    streetAddress: "",
    city: "",
    state: "",
    postalCode: "",
    country: "United States"
  });

  useEffect(() => {
    fetchGuests();
  }, [currentPage, searchQuery]);

  const fetchGuests = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        query: searchQuery,
        page: currentPage.toString(),
        limit: limit.toString()
      });
      const res = await fetch(`/api/guests?${queryParams.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setGuests(data.guests || []);
        setTotalPages(data.totalPages || 1);
        setTotalCount(data.total || 0);

        // Auto select the first guest if none is selected
        if (data.guests && data.guests.length > 0 && !selectedGuest) {
          setSelectedGuest(data.guests[0]);
        } else if (selectedGuest) {
          // Update selected guest data
          const updated = data.guests.find((g: Guest) => g.guest_id === selectedGuest.guest_id);
          if (updated) setSelectedGuest(updated);
        }
      } else {
        setError("Failed to load guests.");
      }
    } catch (err) {
      setError("Failed to fetch guest directory.");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors(prev => {
        const updated = { ...prev };
        delete updated[name];
        return updated;
      });
    }
  };

  const handleCloseModal = () => {
    setIsAddModalOpen(false);
    setEditingGuest(null);
    setFieldErrors({});
    setFormData({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      nationality: "United States",
      idNumber: "",
      idType: "Passport",
      streetAddress: "",
      city: "",
      state: "",
      postalCode: "",
      country: "United States"
    });
  };

  const handleEditClick = (guest: Guest) => {
    setEditingGuest(guest);
    setFieldErrors({});
    const nameParts = guest.name.trim().split(" ");
    const firstName = nameParts[0] || "";
    const lastName = nameParts.slice(1).join(" ") || "";
    const addr = parseAddress(guest.address);

    setFormData({
      firstName,
      lastName,
      email: guest.email || "",
      phone: guest.phone,
      nationality: addr.country || "United States",
      idNumber: guest.id_number || "",
      idType: guest.id_type || "Passport",
      streetAddress: addr.street,
      city: addr.city,
      state: addr.state,
      postalCode: addr.postal,
      country: addr.country || "United States"
    });
    setIsAddModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const validation = validateData(guestDirectorySchema, formData);
    if (!validation.success) {
      setFieldErrors(validation.errors);
      setError(validation.message);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    setSuccess("");

    // Combine address fields into a single string for storage
    const fullAddress = [
      formData.streetAddress.trim(),
      formData.city.trim(),
      formData.state.trim(),
      formData.postalCode.trim(),
      formData.country.trim()
    ].filter(Boolean).join(", ");

    const fullName = `${formData.firstName.trim()} ${formData.lastName.trim()}`;

    try {
      const url = "/api/guests";
      const method = editingGuest ? "PUT" : "POST";
      const body = {
        name: fullName,
        phone: formData.phone.trim(),
        email: formData.email.trim() || null,
        address: fullAddress || null,
        id_type: formData.idType,
        id_number: formData.idNumber.trim() || null,
        id_verified: true, // Default verified when manually input by staff
        ...(editingGuest && { guest_id: editingGuest.guest_id })
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });

      if (res.ok) {
        const savedGuest = await res.json();
        setSuccess(`Guest "${fullName}" ${editingGuest ? "updated" : "created"} successfully!`);
        handleCloseModal();
        // Select the saved guest
        setSelectedGuest(savedGuest);
        // Refresh directory
        fetchGuests();
      } else {
        const errData = await res.json();
        setError(errData.error || `Failed to ${editingGuest ? "update" : "create"} guest record.`);
      }
    } catch (err) {
      setError(`Network error when ${editingGuest ? "updating" : "creating"} guest.`);
    } finally {
      setSubmitting(false);
    }
  };

  // Helper to get initials
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map(n => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();
  };

  // Parse custom address fields if possible
  const parseAddress = (addressStr: string | null) => {
    if (!addressStr) return { street: "", city: "", state: "", postal: "", country: "" };
    const parts = addressStr.split(",").map(p => p.trim());
    return {
      street: parts[0] || "",
      city: parts[1] || "",
      state: parts[2] || "",
      postal: parts[3] || "",
      country: parts[4] || ""
    };
  };

  const selectedAddress = parseAddress(selectedGuest?.address || null);

  // Format guest ID e.g. #GST-1042
  const formatGuestId = (uuid: string) => {
    return `#GST-${uuid.substring(0, 4).toUpperCase()}`;
  };

  const getGuestStatus = (guest: Guest) => {
    if (!guest.bookings || guest.bookings.length === 0) return "No Bookings";
    const now = new Date();
    const hasActive = guest.bookings.some(b => {
      const checkIn = new Date(b.check_in);
      const checkOut = new Date(b.check_out);
      return b.status === "Checked_In" || (now >= checkIn && now <= checkOut && b.status === "Reserved");
    });
    return hasActive ? "Active Stay" : "Inactive";
  };

  // Close filter dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
        setIsFilterOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // ─── Export Guest Directory (CSV) ───
  const handleExportGuests = async () => {
    setExporting(true);
    setError("");
    setSuccess("");
    try {
      // Fetch complete guest list for export
      const queryParams = new URLSearchParams({
        query: searchQuery,
        page: "1",
        limit: "1000"
      });
      const res = await fetch(`/api/guests?${queryParams.toString()}`);
      let exportData: Guest[] = guests;
      if (res.ok) {
        const data = await res.json();
        if (data.guests && data.guests.length > 0) {
          exportData = data.guests;
        }
      }

      if (exportData.length === 0) {
        setError("No guest records available to export.");
        setExporting(false);
        return;
      }

      const headers = [
        "Guest ID",
        "Full Name",
        "Email Address",
        "Contact Phone",
        "ID Type",
        "ID Number",
        "ID Verified",
        "Address",
        "Total Bookings",
        "Status"
      ];

      const rows = exportData.map(g => [
        formatGuestId(g.guest_id),
        `"${(g.name || "").replace(/"/g, '""')}"`,
        `"${(g.email || "").replace(/"/g, '""')}"`,
        `"${(g.phone || "").replace(/"/g, '""')}"`,
        `"${(g.id_type || "").replace(/"/g, '""')}"`,
        `"${(g.id_number || "").replace(/"/g, '""')}"`,
        g.id_verified ? "Verified" : "Unverified",
        `"${(g.address || "").replace(/"/g, '""')}"`,
        (g._count?.bookings ?? g.bookings?.length ?? 0).toString(),
        `"${getGuestStatus(g)}"`
      ]);

      const csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `guests_directory_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      setSuccess(`Successfully exported ${exportData.length} guest records to CSV.`);
    } catch (err) {
      console.error("Export error:", err);
      setError("Failed to export guest directory.");
    } finally {
      setExporting(false);
    }
  };

  // ─── Print / Export Guest Ledger (PDF) ───
  const handlePrintLedger = () => {
    if (!selectedGuest) {
      setError("Please select a guest first to print their ledger.");
      return;
    }
    setPrintingLedger(true);
    setError("");
    setSuccess("");
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      // ─── Header Band ───
      doc.setFillColor(15, 23, 42); // slate-900
      doc.rect(0, 0, pageWidth, 32, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(255, 255, 255);
      doc.text("DompeRest HOTEL & RESORTS", 14, 15);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184); // slate-400
      doc.text("Luxury Hospitality & Management System | Official Guest Ledger & Folio Statement", 14, 23);

      const printDate = new Date().toLocaleString();
      doc.setFontSize(7);
      doc.text(`Generated: ${printDate}`, pageWidth - 14, 23, { align: "right" });

      // ─── Guest Summary Card ───
      let y = 40;
      doc.setFillColor(248, 250, 252); // slate-50
      doc.setDrawColor(226, 232, 240); // slate-200
      doc.roundedRect(14, y, pageWidth - 28, 42, 3, 3, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(15, 23, 42);
      doc.text(selectedGuest.name, 20, y + 10);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(37, 99, 235); // blue-600
      doc.text(formatGuestId(selectedGuest.guest_id), 20, y + 17);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105); // slate-600
      doc.text(`Phone: ${selectedGuest.phone || "N/A"}`, 20, y + 25);
      doc.text(`Email: ${selectedGuest.email || "N/A"}`, 20, y + 32);

      // Right column of summary card
      const midX = 110;
      doc.text(`ID Document: ${selectedGuest.id_type || "Passport"} - ${selectedGuest.id_number || "N/A"}`, midX, y + 10);
      doc.text(`Status: ${getGuestStatus(selectedGuest)}`, midX, y + 17);
      doc.text(`Address: ${selectedGuest.address || "No address recorded"}`, midX, y + 25, { maxWidth: pageWidth - midX - 20 });

      y += 50;

      // ─── Section Title: Stay & Booking History ───
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text("GUEST FOLIO & STAY HISTORY", 14, y);

      y += 5;

      // Table Header
      doc.setFillColor(30, 41, 59); // slate-800
      doc.rect(14, y, pageWidth - 28, 8, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(255, 255, 255);
      doc.text("BOOKING REF", 18, y + 5.5);
      doc.text("CHECK IN", 52, y + 5.5);
      doc.text("CHECK OUT", 82, y + 5.5);
      doc.text("ROOM DETAILS", 112, y + 5.5);
      doc.text("STATUS", 148, y + 5.5);
      doc.text("TOTAL CHARGES (Rs.)", pageWidth - 18, y + 5.5, { align: "right" });

      y += 8;

      // Table Rows
      const bookings = selectedGuest.bookings || [];
      let lifetimeSpend = 0;

      if (bookings.length === 0) {
        doc.setFillColor(255, 255, 255);
        doc.rect(14, y, pageWidth - 28, 12, "F");
        doc.setFont("helvetica", "italic");
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);
        doc.text("No past or active bookings recorded on file for this guest.", pageWidth / 2, y + 7, { align: "center" });
        y += 12;
      } else {
        bookings.forEach((b, idx) => {
          if (y > pageHeight - 45) {
            doc.addPage();
            y = 20;
            // Re-draw table header
            doc.setFillColor(30, 41, 59);
            doc.rect(14, y, pageWidth - 28, 8, "F");
            doc.setFont("helvetica", "bold");
            doc.setFontSize(7.5);
            doc.setTextColor(255, 255, 255);
            doc.text("BOOKING REF", 18, y + 5.5);
            doc.text("CHECK IN", 52, y + 5.5);
            doc.text("CHECK OUT", 82, y + 5.5);
            doc.text("ROOM DETAILS", 112, y + 5.5);
            doc.text("STATUS", 148, y + 5.5);
            doc.text("TOTAL CHARGES (Rs.)", pageWidth - 18, y + 5.5, { align: "right" });
            y += 8;
          }

          const bg = idx % 2 === 0 ? 255 : 248;
          doc.setFillColor(bg, bg, bg);
          doc.rect(14, y, pageWidth - 28, 8, "F");

          const bookingTotal = b.payments?.reduce((s, p) => s + (Number(p.amount) || 0), 0) || 0;
          lifetimeSpend += bookingTotal;

          const checkInFormatted = new Date(b.check_in).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
          const checkOutFormatted = new Date(b.check_out).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

          doc.setFont("helvetica", "normal");
          doc.setFontSize(7.5);
          doc.setTextColor(51, 65, 85);
          doc.text(`#${(b.booking_id || "").substring(0, 8).toUpperCase()}`, 18, y + 5.5);
          doc.text(checkInFormatted, 52, y + 5.5);
          doc.text(checkOutFormatted, 82, y + 5.5);
          doc.text(`${b.room?.room_type || "Standard"} #${b.room?.room_number || "—"}`, 112, y + 5.5);
          doc.text((b.status || "").replace("_", " "), 148, y + 5.5);
          doc.setFont("helvetica", "bold");
          doc.text(`Rs. ${bookingTotal.toFixed(2)}`, pageWidth - 18, y + 5.5, { align: "right" });

          y += 8;
        });
      }

      // ─── Financial Totals Block ───
      y += 6;
      if (y > pageHeight - 55) {
        doc.addPage();
        y = 20;
      }

      doc.setFillColor(241, 245, 249); // slate-100
      doc.roundedRect(pageWidth - 90, y, 76, 24, 2, 2, "F");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      doc.text("Total Stays Recorded:", pageWidth - 86, y + 8);
      doc.text("Total Folio Payments:", pageWidth - 86, y + 16);

      doc.setFont("helvetica", "bold");
      doc.setTextColor(15, 23, 42);
      doc.text(`${bookings.length}`, pageWidth - 18, y + 8, { align: "right" });
      doc.setTextColor(22, 101, 52); // emerald-700
      doc.text(`Rs. ${lifetimeSpend.toFixed(2)}`, pageWidth - 18, y + 16, { align: "right" });

      // ─── Footer Signatures & System Notice ───
      const footerY = Math.max(y + 36, pageHeight - 25);
      doc.setDrawColor(203, 213, 225);
      doc.setLineDashPattern([1, 1], 0);
      doc.line(14, footerY, 70, footerY);
      doc.line(pageWidth - 70, footerY, pageWidth - 14, footerY);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text("Front Desk Officer Signature", 14, footerY + 5);
      doc.text("Guest Signature / Acceptance", pageWidth - 70, footerY + 5);

      doc.setFontSize(6.5);
      doc.text("DompeRest Hotel Management System — Confidential Official Guest Ledger", pageWidth / 2, pageHeight - 8, { align: "center" });

      // Save and download PDF
      const cleanGuestName = (selectedGuest.name || "Guest").replace(/[^a-zA-Z0-9_-]/g, "_");
      const filename = `Guest_Ledger_${cleanGuestName}_${formatGuestId(selectedGuest.guest_id).replace("#", "")}.pdf`;

      doc.save(filename);

      setSuccess(`Guest ledger PDF for "${selectedGuest.name}" generated and downloaded!`);
    } catch (err) {
      console.error("Print ledger error:", err);
      setError("Failed to generate Guest Ledger PDF.");
    } finally {
      setPrintingLedger(false);
    }
  };

  // Filtered guests list based on status filter
  const displayedGuests = guests.filter(g => {
    if (statusFilter === "active") return getGuestStatus(g) === "Active Stay";
    if (statusFilter === "nobooking") return getGuestStatus(g) === "No Bookings";
    return true;
  });

  return (
    <div className="flex flex-col lg:flex-row gap-6 min-h-[calc(100vh-100px)]">
      {/* Left side: Guest Directory Table */}
      <div className="flex-1 bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col">
        {/* Header toolbar */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Guest Directory</h2>
            <p className="text-xs text-slate-500 mt-1">Manage {totalCount} total registered guests</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search guests by name, email or ID..."
                value={searchQuery}
                onChange={e => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            {/* Filter Button & Dropdown */}
            <div className="relative" ref={filterRef}>
              <button
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                title="Filter Guests"
                className={`p-2 border border-slate-200 dark:border-slate-800 rounded-xl transition-colors cursor-pointer ${
                  statusFilter !== "all"
                    ? "bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900"
                }`}
              >
                <Filter className="h-4 w-4" />
              </button>

              {isFilterOpen && (
                <div className="absolute right-0 mt-2 w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg z-20 py-1.5 text-xs">
                  <div className="px-3 py-1.5 font-bold text-[10px] text-slate-400 uppercase tracking-wider">
                    Filter by Status
                  </div>
                  <button
                    onClick={() => {
                      setStatusFilter("all");
                      setIsFilterOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center justify-between ${
                      statusFilter === "all" ? "font-bold text-blue-600 dark:text-blue-400" : "text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <span>All Guests</span>
                    {statusFilter === "all" && <CheckCircle className="h-3.5 w-3.5 text-blue-600" />}
                  </button>
                  <button
                    onClick={() => {
                      setStatusFilter("active");
                      setIsFilterOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center justify-between ${
                      statusFilter === "active" ? "font-bold text-emerald-600 dark:text-emerald-400" : "text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <span>Active Stay</span>
                    {statusFilter === "active" && <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />}
                  </button>
                  <button
                    onClick={() => {
                      setStatusFilter("nobooking");
                      setIsFilterOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center justify-between ${
                      statusFilter === "nobooking" ? "font-bold text-slate-600 dark:text-slate-400" : "text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <span>No Bookings</span>
                    {statusFilter === "nobooking" && <CheckCircle className="h-3.5 w-3.5 text-slate-500" />}
                  </button>
                </div>
              )}
            </div>

            {/* Export / Download CSV Button */}
            <button
              onClick={handleExportGuests}
              disabled={exporting}
              title="Export Guest Directory (CSV)"
              className="p-2 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {exporting ? (
                <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              ) : (
                <Download className="h-4 w-4" />
              )}
            </button>

            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add Guest
            </button>
          </div>
        </div>

        {/* Status Messages */}
        {error && (
          <div className="mx-6 mt-4 p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-xl text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="mx-6 mt-4 p-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 rounded-xl text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
            <CheckCircle className="h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* Directory Table */}
        <div className="flex-1 overflow-x-auto">
          {loading ? (
            <div className="py-20 text-center text-slate-400 text-sm">Loading guest data...</div>
          ) : displayedGuests.length === 0 ? (
            <div className="py-20 text-center text-slate-400 text-sm flex flex-col items-center justify-center">
              <User className="h-10 w-10 text-slate-300 mb-2" />
              <p className="font-semibold text-slate-600 dark:text-slate-400">No guests found</p>
              <p className="text-xs text-slate-500 mt-1">
                {statusFilter !== "all" ? "No guests match the selected filter." : "Try broadening your search criteria."}
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                  <th className="px-6 py-4 w-28">Guest ID</th>
                  <th className="px-6 py-4">Full Name</th>
                  <th className="px-6 py-4">Email Address</th>
                  <th className="px-6 py-4">Contact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-900 text-xs">
                {displayedGuests.map(guest => {
                  const isSelected = selectedGuest?.guest_id === guest.guest_id;
                  return (
                    <tr
                      key={guest.guest_id}
                      onClick={() => setSelectedGuest(guest)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-blue-50/30 dark:bg-blue-950/10 border-l-4 border-l-blue-600"
                          : "hover:bg-slate-50/50 dark:hover:bg-slate-900/50"
                      }`}
                    >
                      <td className="px-6 py-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                        {formatGuestId(guest.guest_id)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-blue-100 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs">
                            {getInitials(guest.name)}
                          </div>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {guest.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-600 dark:text-slate-400">
                        {guest.email || "—"}
                      </td>
                      <td className="px-6 py-4 font-semibold text-slate-700 dark:text-slate-300">
                        {guest.phone}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer pagination */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Showing {Math.min((currentPage - 1) * limit + 1, totalCount)} to{" "}
            {Math.min(currentPage * limit, totalCount)} of {totalCount} guests
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="p-1.5 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 disabled:opacity-50 disabled:hover:bg-transparent"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-1.5 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 disabled:opacity-50 disabled:hover:bg-transparent"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Right side: Guest Profile Panel */}
      <div className="w-full lg:w-96 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-6 flex flex-col space-y-6">
        {selectedGuest ? (
          <>
            {/* Header info */}
            <div className="text-center pb-6 border-b border-slate-200 dark:border-slate-800 relative">
              <div className="absolute right-0 top-0 flex gap-2">
                <button
                  onClick={() => handleEditClick(selectedGuest)}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900"
                >
                  <Edit className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Avatar circle */}
              <div className="relative inline-block">
                <div className="h-20 w-20 rounded-full bg-blue-100 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-2xl mx-auto ring-4 ring-blue-50/50">
                  {getInitials(selectedGuest.name)}
                </div>
                <span
                  className={`absolute bottom-0 right-0 h-4 w-4 rounded-full border-2 border-white dark:border-slate-950 ${
                    getGuestStatus(selectedGuest) === "Active Stay" ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-700"
                  }`}
                />
              </div>

              <h3 className="text-lg font-bold text-slate-850 dark:text-white mt-3">
                {selectedGuest.name}
              </h3>
              <p className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400 mt-1">
                {formatGuestId(selectedGuest.guest_id)}
              </p>

              {/* Status Badge */}
              <div className="mt-3 inline-block">
                <span
                  className={`px-3 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase ${
                    getGuestStatus(selectedGuest) === "Active Stay"
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-450 border border-emerald-100 dark:border-emerald-900/30"
                      : "bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-400 border border-slate-200 dark:border-slate-800"
                  }`}
                >
                  {getGuestStatus(selectedGuest)}
                </span>
              </div>
            </div>

            {/* Address Details */}
            <div className="space-y-3 pb-6 border-b border-slate-200 dark:border-slate-800">
              <span className="block text-[10px] font-bold text-slate-400 dark:text-slate-550 uppercase tracking-wider flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                Address Information
              </span>

              {selectedGuest.address ? (
                <div className="grid grid-cols-2 gap-y-3 gap-x-2 text-xs">
                  <div className="col-span-2">
                    <span className="block text-[10px] text-slate-400 font-semibold mb-0.5">Street</span>
                    <p className="font-semibold text-slate-700 dark:text-slate-300">
                      {selectedAddress.street || "—"}
                    </p>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 font-semibold mb-0.5">City</span>
                    <p className="font-semibold text-slate-700 dark:text-slate-300">
                      {selectedAddress.city || "—"}
                    </p>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 font-semibold mb-0.5">State</span>
                    <p className="font-semibold text-slate-700 dark:text-slate-300">
                      {selectedAddress.state || "—"}
                    </p>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 font-semibold mb-0.5">Postal Code</span>
                    <p className="font-semibold text-slate-700 dark:text-slate-300">
                      {selectedAddress.postal || "—"}
                    </p>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 font-semibold mb-0.5">Country</span>
                    <p className="font-semibold text-slate-700 dark:text-slate-300">
                      {selectedAddress.country || "—"}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">No address details stored.</p>
              )}
            </div>

            {/* Booking History */}
            <div className="flex-1 flex flex-col min-h-0 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-550 uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  Booking History
                </span>
                <span className="text-[10px] bg-slate-100 dark:bg-slate-900 px-2 py-0.5 rounded-full font-bold text-slate-500">
                  {selectedGuest.bookings?.length || 0} Total
                </span>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 max-h-60">
                {!selectedGuest.bookings || selectedGuest.bookings.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-4 text-center">No bookings recorded.</p>
                ) : (
                  selectedGuest.bookings.map(booking => {
                    const checkInDate = new Date(booking.check_in).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric"
                    });
                    const checkOutDate = new Date(booking.check_out).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric"
                    });
                    const price = booking.payments?.reduce((sum, p) => sum + (Number(p.amount) || 0), 0) || 0;

                    return (
                      <div
                        key={booking.booking_id}
                        className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl space-y-2"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-slate-700 dark:text-slate-300">
                            {checkInDate} - {checkOutDate}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[8px] font-bold tracking-wide uppercase ${
                              booking.status === "Checked_In" || booking.status === "Checked_Out"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-450 border border-emerald-100 dark:border-emerald-900/30"
                                : booking.status === "Cancelled"
                                ? "bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-450 border border-rose-100 dark:border-rose-900/30"
                                : "bg-blue-50 text-blue-700 dark:bg-blue-950/20 dark:text-blue-450 border border-blue-100 dark:border-blue-900/30"
                            }`}
                          >
                            {booking.status.replace("_", " ")}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-500">
                          <span>
                            {booking.room.room_type} #{booking.room.room_number}
                          </span>
                          <span className="font-bold text-slate-700 dark:text-slate-300">
                            Rs. {price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Print button */}
            <button
              onClick={handlePrintLedger}
              disabled={printingLedger || !selectedGuest}
              className="w-full py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {printingLedger ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
              ) : (
                <Printer className="h-3.5 w-3.5" />
              )}
              {printingLedger ? "Generating Ledger..." : "Print Guest Ledger"}
            </button>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-sm">
            <User className="h-10 w-10 text-slate-350 mb-2" />
            <p className="font-semibold">No profile loaded</p>
            <p className="text-xs text-slate-500 mt-1">Select a guest from directory.</p>
          </div>
        )}
      </div>

      {/* Add New Guest Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 max-w-lg w-full rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-850 dark:text-slate-100">
                {editingGuest ? "Edit Guest Details" : "Add New Guest"}
              </h3>
              <button
                onClick={handleCloseModal}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    First Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    placeholder="e.g. John"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2 border rounded-lg text-xs bg-transparent outline-none focus:ring-2 focus:ring-blue-500 ${
                      fieldErrors.firstName
                        ? "border-rose-500 ring-1 ring-rose-500/25"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  />
                  <FormFieldError error={fieldErrors.firstName} />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Last Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    placeholder="e.g. Doe"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2 border rounded-lg text-xs bg-transparent outline-none focus:ring-2 focus:ring-blue-500 ${
                      fieldErrors.lastName
                        ? "border-rose-500 ring-1 ring-rose-500/25"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  />
                  <FormFieldError error={fieldErrors.lastName} />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  placeholder="john.doe@example.com"
                  value={formData.email}
                  onChange={handleInputChange}
                  className={`w-full px-3 py-2 border rounded-lg text-xs bg-transparent outline-none focus:ring-2 focus:ring-blue-500 ${
                    fieldErrors.email
                      ? "border-rose-500 ring-1 ring-rose-500/25"
                      : "border-slate-200 dark:border-slate-800"
                  }`}
                />
                <FormFieldError error={fieldErrors.email} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Phone Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    placeholder="+1 (555) 000-0000"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2 border rounded-lg text-xs bg-transparent outline-none focus:ring-2 focus:ring-blue-500 ${
                      fieldErrors.phone
                        ? "border-rose-500 ring-1 ring-rose-500/25"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  />
                  <FormFieldError error={fieldErrors.phone} />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Nationality
                  </label>
                  <input
                    type="text"
                    name="nationality"
                    placeholder="e.g. American"
                    value={formData.nationality}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-xs bg-transparent outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    ID Type
                  </label>
                  <select
                    name="idType"
                    value={formData.idType}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-xs bg-white dark:bg-slate-950 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Passport">Passport</option>
                    <option value="NIC">NIC</option>
                    <option value="License">Driving License</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    ID / Passport Number
                  </label>
                  <input
                    type="text"
                    name="idNumber"
                    placeholder="Enter identification number"
                    value={formData.idNumber}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2 border rounded-lg text-xs bg-transparent outline-none focus:ring-2 focus:ring-blue-500 ${
                      fieldErrors.idNumber
                        ? "border-rose-500 ring-1 ring-rose-500/25"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  />
                  <FormFieldError error={fieldErrors.idNumber} />
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-4">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Address Information
                </span>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Street Address
                  </label>
                  <input
                    type="text"
                    name="streetAddress"
                    placeholder="123 Main St"
                    value={formData.streetAddress}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-xs bg-transparent outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      name="city"
                      placeholder="e.g. New York"
                      value={formData.city}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-xs bg-transparent outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      State / Province
                    </label>
                    <input
                      type="text"
                      name="state"
                      placeholder="e.g. NY"
                      value={formData.state}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-xs bg-transparent outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Postal Code
                    </label>
                    <input
                      type="text"
                      name="postalCode"
                      placeholder="e.g. 10001"
                      value={formData.postalCode}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-xs bg-transparent outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Country
                    </label>
                    <input
                      type="text"
                      name="country"
                      placeholder="e.g. United States"
                      value={formData.country}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-xs bg-transparent outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {submitting ? (editingGuest ? "Updating..." : "Saving...") : (editingGuest ? "Update Guest" : "Save Guest")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
