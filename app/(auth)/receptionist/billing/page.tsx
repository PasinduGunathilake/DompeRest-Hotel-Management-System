"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { 
  Receipt, 
  Search, 
  Download, 
  ArrowLeft, 
  RefreshCw, 
  CreditCard, 
  Calendar,
  CheckCircle,
  FileText,
  DollarSign
} from "lucide-react";

interface Payment {
  method: string;
  reference_no?: string | null;
  paid_at: string;
}

interface Guest {
  name: string;
  phone: string;
}

interface Room {
  room_number: string;
  room_type: string;
}

interface Booking {
  booking_id: string;
  guest: Guest;
  room: Room;
  payments: Payment[];
}

interface Bill {
  bill_id: string;
  room_charges: number | string;
  food_charges: number | string;
  other_charges: number | string;
  discount: number | string;
  total_amount: number | string;
  status: string;
  generated_at: string;
  booking: Booking;
}

export default function BillingHistoryPage() {
  const router = useRouter();

  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    fetchBills();
  }, [searchQuery, page]);

  const fetchBills = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/receptionist/bills?query=${encodeURIComponent(searchQuery)}&page=${page}&limit=15`
      );
      if (res.ok) {
        const data = await res.json();
        setBills(data.bills || []);
        setTotalPages(data.totalPages || 1);
        setTotalCount(data.totalCount || 0);
      } else {
        setError("Failed to fetch billing records.");
      }
    } catch (err) {
      setError("Network error loading billing history.");
    } finally {
      setLoading(false);
    }
  };

  // Calculate stats on current fetched page
  const totalRevenueOnPage = bills.reduce(
    (sum, bill) => sum + Number(bill.total_amount || 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Top Navigation & Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/receptionist")}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
              Billing History & Invoice Archival
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              Search past finalized checkouts, inspect ledger summaries, and download PDF invoices.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2 text-center shadow-sm">
            <span className="block text-[10px] text-slate-400 font-medium uppercase tracking-wider">Total Invoices</span>
            <span className="text-lg font-bold text-slate-800 dark:text-slate-200">{totalCount}</span>
          </div>

          <button
            onClick={fetchBills}
            disabled={loading}
            className="p-3 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-600 dark:text-slate-300 transition-colors disabled:opacity-50"
            title="Refresh history"
          >
            <RefreshCw className={`h-5 w-5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900 p-4 rounded-xl text-rose-700 dark:text-rose-400 text-sm">
          {error}
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by guest name, room number, or invoice ID..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-transparent text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
        <div className="text-xs text-slate-400 font-medium">
          Showing page {page} of {totalPages} ({totalCount} total results)
        </div>
      </div>

      {/* Main Invoices Table */}
      {loading ? (
        <div className="py-20 text-center text-slate-400">Loading invoice database...</div>
      ) : bills.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-2xl">
          <Receipt className="h-10 w-10 text-slate-300 mb-2" />
          <p className="font-semibold text-sm">No historic invoices found</p>
          <p className="text-xs text-slate-500 mt-1">Try adjusting your search query or perform a checkout.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden space-y-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                  <th className="px-6 py-4">Invoice ID</th>
                  <th className="px-6 py-4">Guest Profile</th>
                  <th className="px-6 py-4">Room No. & Type</th>
                  <th className="px-6 py-4">Final Amount</th>
                  <th className="px-6 py-4">Payment Method</th>
                  <th className="px-6 py-4">Settlement Date</th>
                  <th className="px-6 py-4 text-right">PDF Export</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-900 text-sm">
                {bills.map((bill) => {
                  const payment = bill.booking?.payments?.[0];
                  const paymentMethodStr = payment?.method ? payment.method.toUpperCase() : "CASH";

                  return (
                    <tr
                      key={bill.bill_id}
                      className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors"
                    >
                      <td className="px-6 py-4 font-mono font-bold text-slate-700 dark:text-slate-300 text-xs">
                        #{bill.bill_id.slice(0, 8)}
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <span className="font-bold text-slate-800 dark:text-slate-100 block">
                            {bill.booking?.guest?.name || "Unknown Guest"}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {bill.booking?.guest?.phone || "N/A"}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          Room {bill.booking?.room?.room_number || "N/A"}
                        </span>
                        <span className="block text-[10px] text-slate-400">
                          {bill.booking?.room?.room_type || "Standard"}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        Rs. {Number(bill.total_amount || 0).toFixed(2)}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border bg-slate-50 text-slate-700 dark:bg-slate-900 dark:text-slate-300 border-slate-200 dark:border-slate-800">
                          {paymentMethodStr}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500 font-mono">
                        {new Date(bill.generated_at).toLocaleDateString([], {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <a
                          href={`/api/invoices/${bill.bill_id}/pdf`}
                          download={`Invoice-${bill.bill_id.slice(0, 8)}.pdf`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-sm cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download PDF
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination controls footer */}
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/20 text-xs">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 disabled:opacity-40 transition-colors"
            >
              Previous
            </button>

            <span className="font-semibold text-slate-600 dark:text-slate-400">
              Page {page} of {totalPages}
            </span>

            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 disabled:opacity-40 transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
