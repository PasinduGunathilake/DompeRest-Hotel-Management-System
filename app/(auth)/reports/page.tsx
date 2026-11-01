"use client";

import { useEffect, useState, useRef } from "react";
import { 
  FileText, 
  Download, 
  TrendingUp, 
  DollarSign, 
  Users, 
  Percent, 
  Calendar,
  Search,
  AlertCircle,
  RefreshCw,
  Clock,
  Layers,
  Utensils,
  ChevronDown,
  FileSpreadsheet,
  FileDown
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";

interface Staff {
  staff_id: string;
  first_name: string;
  last_name: string;
  role: string;
  department: string;
}

interface Attendance {
  att_id: string;
  date: string;
  status: string;
  clock_in: string;
  clock_out: string | null;
  staff: Staff;
}

interface Room {
  room_number: string;
}

interface Guest {
  name: string;
}

interface Booking {
  booking_id: string;
  check_in: string;
  check_out: string;
  status: string;
  room: Room;
}

interface Bill {
  bill_id: string;
  room_charges: number | string;
  food_charges: number | string;
  total_amount: number | string;
  generated_at: string;
}

interface Payment {
  payment_id: string;
  booking_id: string;
  amount: number | string;
  method: string;
  reference_no: string | null;
  refund_amount: number | string;
  paid_at: string;
  booking: {
    room: Room;
    guest: Guest;
  };
  cashier: {
    first_name: string;
    last_name: string;
  };
}

interface ReportsData {
  totalRooms: number;
  bookings: Booking[];
  bills: Bill[];
  attendance: Attendance[];
  payments: Payment[];
}

export default function ReportsDashboard() {
  const [data, setData] = useState<ReportsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  const [timeframe, setTimeframe] = useState<7 | 30>(30); // 7 or 30 days
  const [searchQuery, setSearchQuery] = useState("");
  const [isMounted, setIsMounted] = useState(false);
  const [showAttDropdown, setShowAttDropdown] = useState(false);
  const [showTxnDropdown, setShowTxnDropdown] = useState(false);
  const attDropdownRef = useRef<HTMLDivElement>(null);
  const txnDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsMounted(true);
    fetchReportsData();
  }, []);

  const fetchReportsData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/reports/data");
      if (res.ok) {
        const result = await res.json();
        setData(result);
        setError("");
      } else {
        const errData = await res.json();
        setError(errData.error || "Failed to load reports database.");
      }
    } catch (err) {
      setError("Network error when fetching analytics data.");
    } finally {
      setLoading(false);
    }
  };

  // Helper to generate past dates
  const getPastDates = (daysCount: number) => {
    const dates = [];
    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      dates.push(d);
    }
    return dates;
  };

  // Process data for charts
  const generateChartData = () => {
    if (!data) return [];
    
    const datesList = getPastDates(timeframe);
    const totalRooms = data.totalRooms;

    return datesList.map((date) => {
      const dateStr = date.toLocaleDateString();
      const d_start = new Date(date);
      const d_end = new Date(date);
      d_end.setHours(23, 59, 59, 999);

      // 1. Calculate Occupancy Rate
      const activeBookings = data.bookings.filter((b) => {
        if (b.status === "Cancelled") return false;
        const checkIn = new Date(b.check_in);
        const checkOut = new Date(b.check_out);
        return checkIn <= d_end && checkOut >= d_start;
      }).length;

      const occupancyRate = totalRooms > 0 
        ? Math.min(100, Math.round((activeBookings / totalRooms) * 100)) 
        : 0;

      // 2. Calculate Revenue (Room vs. Food)
      const dayBills = data.bills.filter((b) => {
        const billDate = new Date(b.generated_at);
        return billDate.toLocaleDateString() === dateStr;
      });

      const roomRevenue = dayBills.reduce((sum, b) => sum + (Number(b.room_charges) || 0), 0);
      const foodRevenue = dayBills.reduce((sum, b) => sum + (Number(b.food_charges) || 0), 0);

      return {
        name: date.toLocaleDateString([], { month: "short", day: "numeric" }),
        "Occupancy Rate (%)": occupancyRate,
        "Room Revenue (Rs.)": roomRevenue,
        "Food Sales (Rs.)": foodRevenue,
        "Total Revenue (Rs.)": roomRevenue + foodRevenue
      };
    });
  };

  // ─── CSV Helper ───
  const downloadCSV = (rows: Record<string, any>[], filename: string) => {
    if (rows.length === 0) return;
    const headers = Object.keys(rows[0]);
    const csvLines = [
      headers.join(","),
      ...rows.map((row) =>
        headers.map((h) => {
          const val = String(row[h] ?? "").replace(/"/g, '""');
          return `"${val}"`;
        }).join(",")
      ),
    ];
    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  };

  // ─── PDF Helper (simple table layout) ───
  const downloadPDF = (title: string, headers: string[], rows: string[][], filename: string) => {
    const doc = new jsPDF({ orientation: rows[0]?.length > 6 ? "landscape" : "portrait" });
    const pageWidth = doc.internal.pageSize.getWidth();

    // Title
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text(title, 14, 18);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 25);

    // Table
    const colCount = headers.length;
    const colWidth = (pageWidth - 28) / colCount;
    const startX = 14;
    let y = 34;

    // Header row
    doc.setFillColor(30, 41, 59);
    doc.rect(startX, y - 5, pageWidth - 28, 8, "F");
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(255, 255, 255);
    headers.forEach((h, i) => {
      doc.text(h.toUpperCase(), startX + i * colWidth + 2, y);
    });
    y += 6;

    // Data rows
    doc.setFont("helvetica", "normal");
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(7);

    rows.forEach((row, rowIdx) => {
      if (y > doc.internal.pageSize.getHeight() - 15) {
        doc.addPage();
        y = 18;
        // Re-draw header
        doc.setFillColor(30, 41, 59);
        doc.rect(startX, y - 5, pageWidth - 28, 8, "F");
        doc.setFont("helvetica", "bold");
        doc.setTextColor(255, 255, 255);
        headers.forEach((h, i) => {
          doc.text(h.toUpperCase(), startX + i * colWidth + 2, y);
        });
        y += 6;
        doc.setFont("helvetica", "normal");
        doc.setTextColor(30, 41, 59);
      }

      if (rowIdx % 2 === 0) {
        doc.setFillColor(248, 250, 252);
        doc.rect(startX, y - 4, pageWidth - 28, 7, "F");
      }

      row.forEach((cell, i) => {
        const truncated = cell.length > 18 ? cell.substring(0, 17) + "…" : cell;
        doc.text(truncated, startX + i * colWidth + 2, y);
      });
      y += 7;
    });

    // Footer
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text("Grand Hotel Management System", 14, doc.internal.pageSize.getHeight() - 8);

    const blob = doc.output("blob");
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => {
      URL.revokeObjectURL(blobUrl);
    }, 1000);
  };

  // ─── Attendance Export Data Builder ───
  const getAttendanceExportRows = () => {
    if (!data) return [];
    return data.attendance.map((att) => ({
      "Staff ID": att.staff.staff_id,
      "Full Name": `${att.staff.first_name} ${att.staff.last_name}`,
      "Role": att.staff.role,
      "Department": att.staff.department,
      "Date": new Date(att.date).toLocaleDateString(),
      "Status": att.status,
      "Clock In": att.status === "absent" ? "00:00" : new Date(att.clock_in).toLocaleTimeString(),
      "Clock Out": att.status === "absent" ? "00:00" : (att.clock_out ? new Date(att.clock_out).toLocaleTimeString() : "N/A")
    }));
  };

  // ─── Transaction Export Data Builder ───
  const getTransactionExportRows = () => {
    if (!data) return [];
    return data.payments.map((pay) => ({
      "Payment ID": pay.payment_id,
      "Booking ID": pay.booking_id,
      "Room Number": pay.booking.room.room_number,
      "Guest Name": pay.booking.guest.name,
      "Amount Paid (Rs.)": String(Number(pay.amount || 0).toFixed(2)),
      "Payment Method": pay.method,
      "Reference No": pay.reference_no || "N/A",
      "Refund Amount (Rs.)": String(Number(pay.refund_amount || 0).toFixed(2)),
      "Processed By": `${pay.cashier.first_name} ${pay.cashier.last_name}`,
      "Paid At": new Date(pay.paid_at).toLocaleString()
    }));
  };

  const handleExportAttendance = (format: "xlsx" | "csv" | "pdf") => {
    const rows = getAttendanceExportRows();
    if (rows.length === 0) { alert("No attendance records to export."); return; }
    const dateStamp = new Date().toISOString().split("T")[0];

    if (format === "csv") {
      downloadCSV(rows, `Hotel_Attendance_${dateStamp}.csv`);
    } else if (format === "pdf") {
      const headers = Object.keys(rows[0]);
      const tableRows = rows.map((r) => headers.map((h) => String(r[h as keyof typeof r])));
      downloadPDF("Staff Attendance Report", headers, tableRows, `Hotel_Attendance_${dateStamp}.pdf`);
    } else {
      const worksheet = XLSX.utils.json_to_sheet(rows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Monthly Attendance");
      XLSX.writeFile(workbook, `Hotel_Attendance_${dateStamp}.xlsx`);
    }
    setShowAttDropdown(false);
  };

  const handleExportTransactions = (format: "xlsx" | "csv" | "pdf") => {
    const rows = getTransactionExportRows();
    if (rows.length === 0) { alert("No transaction records to export."); return; }
    const dateStamp = new Date().toISOString().split("T")[0];

    if (format === "csv") {
      downloadCSV(rows, `Transactions_Report_${dateStamp}.csv`);
    } else if (format === "pdf") {
      const headers = Object.keys(rows[0]);
      const tableRows = rows.map((r) => headers.map((h) => String(r[h as keyof typeof r])));
      downloadPDF("Invoice Transactions Report", headers, tableRows, `Transactions_Report_${dateStamp}.pdf`);
    } else {
      const worksheet = XLSX.utils.json_to_sheet(rows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Payments Registry");
      XLSX.writeFile(workbook, `Transactions_Report_${dateStamp}.xlsx`);
    }
    setShowTxnDropdown(false);
  };

  // Attendance filter
  const getFilteredAttendance = () => {
    if (!data) return [];
    return data.attendance.filter(
      (att) =>
        `${att.staff.first_name} ${att.staff.last_name}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        att.staff.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
        att.status.toLowerCase().includes(searchQuery.toLowerCase())
    );
  };

  // Compile calculations
  const chartData = generateChartData();
  const averageOccupancy = chartData.length > 0 
    ? Math.round(chartData.reduce((acc, curr) => acc + curr["Occupancy Rate (%)"], 0) / chartData.length)
    : 0;

  const totalRoomRevenue = data?.bills ? data.bills.reduce((acc, b) => acc + (Number(b.room_charges) || 0), 0) : 0;
  const totalFoodRevenue = data?.bills ? data.bills.reduce((acc, b) => acc + (Number(b.food_charges) || 0), 0) : 0;

  const filteredAttendance = getFilteredAttendance();

  return (
    <div className="space-y-6">
      {/* Top Banner Dashboard Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 to-indigo-950 p-6 rounded-2xl text-white shadow-lg border border-indigo-900/30">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-500/20 rounded-xl border border-indigo-500/30">
            <FileText className="h-8 w-8 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Reports & Analytics</h2>
            <p className="text-indigo-200/70 text-sm mt-0.5">Visualize occupancy rates, monitor revenue, and download spreadsheet logs.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => {
              setLoading(true);
              fetchReportsData();
            }}
            disabled={loading}
            className="p-3 bg-white/10 hover:bg-white/20 border border-white/10 text-white rounded-xl transition-colors disabled:opacity-50"
            title="Refresh database records"
          >
            <RefreshCw className={`h-5 w-5 ${loading ? "animate-spin" : ""}`} />
          </button>

          {/* Attendance Export Dropdown */}
          <div className="relative" ref={attDropdownRef}>
            <button
              onClick={() => { setShowAttDropdown(!showAttDropdown); setShowTxnDropdown(false); }}
              disabled={loading || !data}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/10 text-white rounded-xl text-xs font-bold transition-colors shadow-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-55"
            >
              <Download className="h-3.5 w-3.5" />
              Export Attendance
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>
            {showAttDropdown && (
              <div className="absolute right-0 top-full mt-2 w-48 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden animate-in fade-in">
                <button onClick={() => handleExportAttendance("pdf")} className="w-full px-4 py-2.5 text-left text-xs text-white hover:bg-white/10 flex items-center gap-2.5 transition-colors">
                  <FileDown className="h-3.5 w-3.5 text-rose-400" />
                  Download as PDF
                </button>
                <button onClick={() => handleExportAttendance("csv")} className="w-full px-4 py-2.5 text-left text-xs text-white hover:bg-white/10 flex items-center gap-2.5 transition-colors">
                  <FileText className="h-3.5 w-3.5 text-emerald-400" />
                  Download as CSV
                </button>
                <button onClick={() => handleExportAttendance("xlsx")} className="w-full px-4 py-2.5 text-left text-xs text-white hover:bg-white/10 flex items-center gap-2.5 transition-colors">
                  <FileSpreadsheet className="h-3.5 w-3.5 text-blue-400" />
                  Download as Excel
                </button>
              </div>
            )}
          </div>

          {/* Transactions Export Dropdown */}
          <div className="relative" ref={txnDropdownRef}>
            <button
              onClick={() => { setShowTxnDropdown(!showTxnDropdown); setShowAttDropdown(false); }}
              disabled={loading || !data}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm inline-flex items-center gap-2 border border-indigo-500/30 cursor-pointer disabled:opacity-55"
            >
              <Download className="h-3.5 w-3.5" />
              Export Transactions
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>
            {showTxnDropdown && (
              <div className="absolute right-0 top-full mt-2 w-48 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden animate-in fade-in">
                <button onClick={() => handleExportTransactions("pdf")} className="w-full px-4 py-2.5 text-left text-xs text-white hover:bg-white/10 flex items-center gap-2.5 transition-colors">
                  <FileDown className="h-3.5 w-3.5 text-rose-400" />
                  Download as PDF
                </button>
                <button onClick={() => handleExportTransactions("csv")} className="w-full px-4 py-2.5 text-left text-xs text-white hover:bg-white/10 flex items-center gap-2.5 transition-colors">
                  <FileText className="h-3.5 w-3.5 text-emerald-400" />
                  Download as CSV
                </button>
                <button onClick={() => handleExportTransactions("xlsx")} className="w-full px-4 py-2.5 text-left text-xs text-white hover:bg-white/10 flex items-center gap-2.5 transition-colors">
                  <FileSpreadsheet className="h-3.5 w-3.5 text-blue-400" />
                  Download as Excel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900 p-4 rounded-xl text-rose-700 dark:text-rose-400 text-sm flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-slate-400">Compiling financial and booking logs...</div>
      ) : !data ? (
        <div className="py-20 text-center text-slate-400 italic">No historical data available.</div>
      ) : (
        <div className="space-y-8">
          {/* Key Stat Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm space-y-2">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider">Avg. Occupancy</span>
                <Percent className="h-4 w-4 text-indigo-500" />
              </div>
              <p className="text-2xl font-bold tracking-tight text-slate-850 dark:text-slate-50">{averageOccupancy}%</p>
              <span className="text-[10px] text-slate-400 font-semibold">Over trailing {timeframe} days</span>
            </div>

            <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm space-y-2">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider">Room Revenue</span>
                <DollarSign className="h-4 w-4 text-emerald-500" />
              </div>
              <p className="text-2xl font-bold tracking-tight text-slate-850 dark:text-slate-50">Rs. {totalRoomRevenue.toFixed(2)}</p>
              <span className="text-[10px] text-slate-400 font-semibold">Consolidated billing invoices</span>
            </div>

            <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm space-y-2">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider">Food Sales</span>
                <Utensils className="h-4 w-4 text-amber-500" />
              </div>
              <p className="text-2xl font-bold tracking-tight text-slate-850 dark:text-slate-50">Rs. {totalFoodRevenue.toFixed(2)}</p>
              <span className="text-[10px] text-slate-400 font-semibold">Room service orders served</span>
            </div>

            <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm space-y-2">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider">Total Revenue</span>
                <TrendingUp className="h-4 w-4 text-indigo-500" />
              </div>
              <p className="text-2xl font-bold tracking-tight text-slate-850 dark:text-slate-50">Rs. {(totalRoomRevenue + totalFoodRevenue).toFixed(2)}</p>
              <span className="text-[10px] text-slate-400 font-semibold">Room bills + dining logs</span>
            </div>
          </div>

          {/* Timeframe Selector & Charts Panel */}
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="font-bold text-slate-850 dark:text-slate-100 text-sm flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-indigo-500" />
                Performance Charts
              </h3>
              <div className="flex gap-1.5">
                <button
                  onClick={() => setTimeframe(7)}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
                    timeframe === 7
                      ? "bg-indigo-600 text-white border-indigo-500"
                      : "bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-50"
                  }`}
                >
                  7 Days
                </button>
                <button
                  onClick={() => setTimeframe(30)}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
                    timeframe === 30
                      ? "bg-indigo-600 text-white border-indigo-500"
                      : "bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-50"
                  }`}
                >
                  30 Days
                </button>
              </div>
            </div>

            {/* Recharts Graphical Columns */}
            {isMounted && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Occupancy Rate Chart */}
                <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm space-y-4">
                  <div>
                    <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400">Occupancy Rates over time</h4>
                    <p className="text-[10px] text-slate-500">Trailing rate percentage calculations</p>
                  </div>
                  <div className="h-72 w-full text-xs">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorOcc" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.1} />
                        <XAxis dataKey="name" stroke="#94a3b8" />
                        <YAxis stroke="#94a3b8" domain={[0, 100]} />
                        <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "none", borderRadius: "12px", color: "#f8fafc" }} />
                        <Area type="monotone" dataKey="Occupancy Rate (%)" stroke="#6366f1" strokeWidth={2.5} fillOpacity={1} fill="url(#colorOcc)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Revenue Streams Chart */}
                <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm space-y-4">
                  <div>
                    <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400">Revenue Stream Breakdown</h4>
                    <p className="text-[10px] text-slate-500">Daily Room Billing charges vs Food Sales comparison</p>
                  </div>
                  <div className="h-72 w-full text-xs">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.1} />
                        <XAxis dataKey="name" stroke="#94a3b8" />
                        <YAxis stroke="#94a3b8" />
                        <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "none", borderRadius: "12px", color: "#f8fafc" }} />
                        <Legend wrapperStyle={{ paddingTop: 10 }} />
                        <Bar dataKey="Room Revenue (Rs.)" fill="#6366f1" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Food Sales (Rs.)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Staff Attendance Sheet Section */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="font-bold text-slate-850 dark:text-slate-100 text-sm flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-indigo-500" />
                Staff Attendance Sheets
              </h3>

              <div className="relative max-w-xs w-full">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search staff, dept, or status..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-lg text-xs bg-transparent outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {filteredAttendance.length === 0 ? (
              <div className="text-center py-10 text-slate-400 italic text-xs border border-dashed border-slate-250 rounded-xl bg-white/30">
                No matching attendance records found.
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                        <th className="px-6 py-3">Staff Member</th>
                        <th className="px-6 py-3">Department</th>
                        <th className="px-6 py-3">Role</th>
                        <th className="px-6 py-3">Date</th>
                        <th className="px-6 py-3">Clock In</th>
                        <th className="px-6 py-3">Clock Out</th>
                        <th className="px-6 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-900 text-xs">
                      {filteredAttendance.slice(0, 15).map((att) => (
                        <tr key={att.att_id} className="hover:bg-slate-50/30 dark:hover:bg-slate-900/20 transition-colors">
                          <td className="px-6 py-3 font-semibold text-slate-800 dark:text-slate-200">
                            {att.staff.first_name} {att.staff.last_name}
                          </td>
                          <td className="px-6 py-3 text-slate-550 dark:text-slate-450">{att.staff.department}</td>
                          <td className="px-6 py-3 text-slate-550 dark:text-slate-450">{att.staff.role}</td>
                          <td className="px-6 py-3 font-semibold">
                            {new Date(att.date).toLocaleDateString([], {
                              month: "short",
                              day: "numeric",
                              year: "numeric"
                            })}
                          </td>
                          <td className="px-6 py-3 font-mono">
                            {att.status === "absent"
                              ? <span className="text-slate-400">00:00</span>
                              : new Date(att.clock_in).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit"
                                })}
                          </td>
                          <td className="px-6 py-3 font-mono">
                            {att.status === "absent" ? (
                              <span className="text-slate-400">00:00</span>
                            ) : att.clock_out ? (
                              new Date(att.clock_out).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit"
                              })
                            ) : (
                              <span className="text-amber-500 font-sans font-semibold">Active Clock-in</span>
                            )}
                          </td>
                          <td className="px-6 py-3">
                            <span className={`inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${
                              att.status === "present"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-450 border-emerald-200 dark:border-emerald-900"
                                : att.status === "late"
                                ? "bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-450 border-amber-200 dark:border-amber-900"
                                : "bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-450 border-rose-200 dark:border-rose-900"
                            }`}>
                              {att.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {filteredAttendance.length > 15 && (
                  <div className="p-3 border-t border-slate-100 dark:border-slate-900 text-center text-[10px] text-slate-400">
                    Showing top 15 records. Use the "Export Attendance" spreadsheet for the full monthly clock report.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
