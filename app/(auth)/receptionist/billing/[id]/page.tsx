"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { FileText, DollarSign, ArrowLeft, CreditCard, ShieldAlert, CheckCircle, Receipt, Download } from "lucide-react";
import { billingCheckoutSchema, validateData } from "@/lib/validations";
import { FormFieldError } from "@/components/ui/form-error";

interface Guest {
  name: string;
  phone: string;
}

interface Room {
  room_number: string;
  room_type: string;
}

interface MenuItem {
  name: string;
  price: number;
}

interface OrderItem {
  quantity: number;
  menu_item: MenuItem;
}

interface FoodOrder {
  order_id: string;
  total: number;
  status: string;
  items: OrderItem[];
}

interface Booking {
  booking_id: string;
  check_in: string;
  check_out: string;
  guest: Guest;
  room: Room;
  food_orders: FoodOrder[];
}

interface BillingData {
  booking: Booking;
  nights: number;
  room_charges: number;
  itemized_stay: { date: string; rate_name: string; price: number }[];
  advance_paid?: number;
}

export default function CheckoutBillingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const resolvedParams = use(params);
  const bookingId = resolvedParams.id;

  const [data, setData] = useState<BillingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);
  const [invoicePdf, setInvoicePdf] = useState("");
  const [settlementResult, setSettlementResult] = useState<{
    advancePaid: number;
    balanceDue: number;
    refundDue: number;
  } | null>(null);

  // Input states
  const [otherCharges, setOtherCharges] = useState("0");
  const [otherChargesNote, setOtherChargesNote] = useState("");
  const [discount, setDiscount] = useState("0");
  
  // Payment states
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [checkoutErrors, setCheckoutErrors] = useState<Record<string, string | undefined>>({});

  useEffect(() => {
    fetchBillingData();
  }, [bookingId]);

  const fetchBillingData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/billing`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      } else {
        const errJson = await res.json().catch(() => null);
        setError(errJson?.error || `Failed to load billing ledger (${res.status} ${res.statusText})`);
      }
    } catch (err: any) {
      setError(err?.message || "Network error when fetching billing info.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-slate-400">Compiling billing details...</div>;
  }

  if (error || !data) {
    return (
      <div className="bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900 p-6 rounded-xl text-red-700 dark:text-red-400 max-w-lg mx-auto mt-10">
        <h3 className="font-bold mb-2">Error</h3>
        <p>{error || "Billing record could not be processed."}</p>
        <button onClick={() => router.back()} className="mt-4 px-4 py-2 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 rounded-lg text-xs font-semibold">
          Go Back
        </button>
      </div>
    );
  }

  const { booking, nights, room_charges, itemized_stay, advance_paid } = data;
  const advancePaid = Number(advance_paid || 0);

  // Aggregate active food orders (exclude cancelled orders)
  const activeOrders = booking.food_orders.filter((o) => o.status !== "cancelled");
  const totalFoodCharges = activeOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);

  // Parse calculations
  const parsedOtherCharges = parseFloat(otherCharges) || 0;
  const parsedDiscount = parseFloat(discount) || 0;
  const grandTotal = Math.max(0, room_charges + totalFoodCharges + parsedOtherCharges - parsedDiscount);
  const balanceDue = Math.max(0, grandTotal - advancePaid);
  const refundDue = advancePaid > grandTotal ? advancePaid - grandTotal : 0;

  const handleCheckout = async () => {
    setError("");

    const validation = validateData(billingCheckoutSchema, {
      room_charges,
      food_charges: totalFoodCharges,
      other_charges: otherCharges,
      discount: discount,
      grand_total: grandTotal,
      payment_method: paymentMethod,
      reference_number: referenceNumber,
    });

    if (!validation.success) {
      setCheckoutErrors(validation.errors);
      setError(validation.message);
      return;
    }
    setCheckoutErrors({});

    setSubmitting(true);

    try {
      const res = await fetch(`/api/bookings/${bookingId}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          room_charges,
          food_charges: totalFoodCharges,
          other_charges: parsedOtherCharges,
          discount: parsedDiscount,
          grand_total: grandTotal,
          payment_method: paymentMethod,
          reference_number: referenceNumber.trim(),
        }),
      });

      if (res.ok) {
        const resJson = await res.json();
        setInvoicePdf(resJson.pdf);
        setSettlementResult({
          advancePaid: resJson.advancePaid ?? advancePaid,
          balanceDue: resJson.balanceDue ?? balanceDue,
          refundDue: resJson.refundDue ?? refundDue,
        });
        setCheckoutSuccess(true);
      } else {
        const errData = await res.json();
        setError(errData.error || "Checkout processing failed.");
      }
    } catch (err) {
      setError("Network error processing checkout.");
    } finally {
      setSubmitting(false);
    }
  };

  const downloadPdf = () => {
    if (!invoicePdf) return;
    try {
      const parts = invoicePdf.split(";base64,");
      const contentType = parts[0].split(":")[1] || "application/pdf";
      const base64Data = parts[1];
      
      const sliceSize = 1024;
      const byteCharacters = atob(base64Data);
      const byteArrays = [];
      
      for (let offset = 0; offset < byteCharacters.length; offset += sliceSize) {
        const slice = byteCharacters.slice(offset, offset + sliceSize);
        const byteNumbers = new Array(slice.length);
        for (let i = 0; i < slice.length; i++) {
          byteNumbers[i] = slice.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        byteArrays.push(byteArray);
      }
      
      const blob = new Blob(byteArrays, { type: contentType });
      const blobUrl = URL.createObjectURL(blob);
      
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `Invoice-${bookingId.slice(0, 8)}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
      }, 1000);
    } catch (e) {
      console.error("Failed to download PDF via Blob URL:", e);
      const link = document.createElement("a");
      link.href = invoicePdf;
      link.download = `Invoice-${bookingId.slice(0, 8)}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  if (checkoutSuccess) {
    return (
      <div className="max-w-md mx-auto mt-12 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-8 rounded-2xl shadow-xl text-center space-y-6">
        <div className="mx-auto h-12 w-12 rounded-full bg-emerald-50 dark:bg-emerald-950/20 flex items-center justify-center text-emerald-600">
          <CheckCircle className="h-8 w-8" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Checkout Complete</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Room {booking.room.room_number} status set to dirty. Cleaning task assigned.</p>
        </div>

        <div className="border border-slate-100 dark:border-slate-800 rounded-xl p-4 bg-slate-50/50 dark:bg-slate-900/50 text-left space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Guest:</span>
            <span className="font-semibold">{booking.guest.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Grand Total:</span>
            <span className="font-semibold">Rs. {grandTotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Advance Paid:</span>
            <span className="font-semibold text-blue-600">Rs. {(settlementResult?.advancePaid ?? advancePaid).toFixed(2)}</span>
          </div>
          {settlementResult && settlementResult.refundDue > 0 ? (
            <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-700 font-bold text-emerald-600">
              <span>Refund Issued to Guest:</span>
              <span>Rs. {settlementResult.refundDue.toFixed(2)}</span>
            </div>
          ) : (
            <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-700 font-bold text-emerald-600">
              <span>Balance Paid:</span>
              <span>Rs. {(settlementResult?.balanceDue ?? balanceDue).toFixed(2)}</span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <button
            onClick={downloadPdf}
            className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-sm transition-colors flex items-center justify-center gap-2"
          >
            <Download className="h-4 w-4" />
            Download PDF Invoice
          </button>
          <button
            onClick={() => router.push("/receptionist")}
            className="w-full py-2 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 rounded-lg font-medium text-sm transition-colors"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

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
          <h2 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Guest Checkout Desk</h2>
          <p className="text-slate-500 dark:text-slate-400">Consolidated ledger billing adjustments and payment checkout.</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900 p-4 rounded-xl text-red-700 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Itemized Ledger Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Guest Stay details */}
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-xl shadow-sm">
            <h3 className="font-semibold text-base text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
              <Receipt className="h-5 w-5 text-blue-600" />
              Stay Summary & Room Charges
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm mb-4">
              <div>
                <p className="text-slate-400 font-semibold">Guest Profile</p>
                <p className="font-bold text-slate-700 dark:text-slate-300 mt-0.5">{booking.guest.name}</p>
                <p className="text-xs text-slate-500 font-mono">{booking.guest.phone}</p>
              </div>
              <div>
                <p className="text-slate-400 font-semibold">Stay Window</p>
                <p className="font-bold text-slate-700 dark:text-slate-300 mt-0.5">
                  Room {booking.room.room_number} ({booking.room.room_type})
                </p>
                <p className="text-xs text-slate-500">
                  {new Date(booking.check_in).toLocaleDateString()} - {new Date(booking.check_out).toLocaleDateString()} ({nights} nights)
                </p>
              </div>
            </div>

            <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Stay Rates Itemized</span>
            <div className="border border-slate-100 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-900 max-h-32 overflow-y-auto">
              {itemized_stay.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center p-2 text-xs">
                  <span className="text-slate-500 font-mono">
                    {new Date(item.date).toLocaleDateString([], { month: "short", day: "numeric" })}
                  </span>
                  <span className="text-slate-400 text-[10px]">{item.rate_name}</span>
                  <span className="font-semibold">Rs. {Number(item.price || 0).toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Food Orders Ledger */}
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-xl shadow-sm">
            <h3 className="font-semibold text-base text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
              <FileText className="h-5 w-5 text-blue-600" />
              Room Service Food Orders
            </h3>
            
            {activeOrders.length === 0 ? (
              <p className="text-xs text-slate-400 italic text-center py-6">No active food orders linked to this booking stay.</p>
            ) : (
              <div className="space-y-4">
                <div className="divide-y divide-slate-100 dark:divide-slate-900 max-h-40 overflow-y-auto">
                  {activeOrders.map((order) => (
                    <div key={order.order_id} className="py-2.5 flex justify-between items-start text-xs">
                      <div>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">Order ID: {order.order_id.slice(0, 8)}</span>
                        <div className="flex flex-wrap gap-x-2 mt-0.5 text-slate-400 text-[10px]">
                          {order.items.map((i, idx) => (
                            <span key={idx}>
                              {i.menu_item.name} (x{i.quantity})
                            </span>
                          ))}
                        </div>
                      </div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">Rs. {Number(order.total || 0).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between items-center text-sm font-semibold border-t border-slate-100 dark:border-slate-800 pt-2 text-slate-800 dark:text-slate-200">
                  <span>Food Total:</span>
                  <span>Rs. {Number(totalFoodCharges || 0).toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Adjustments: Extras & Discounts */}
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-xl shadow-sm space-y-4">
            <h3 className="font-semibold text-base text-slate-800 dark:text-slate-100 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
              <DollarSign className="h-5 w-5 text-blue-600" />
              Ledger Adjustments & Additions
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Additional Fees (Laundry, Damages etc.)</label>
                <div className="relative">
                  <span className="absolute left-2.5 top-2 text-xs text-slate-400">Rs.</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={otherCharges}
                    onChange={(e) => {
                      setOtherCharges(e.target.value);
                      if (checkoutErrors.other_charges) {
                        setCheckoutErrors((prev) => {
                          const { other_charges, ...rest } = prev;
                          return rest;
                        });
                      }
                    }}
                    className={`w-full pl-9 pr-3 py-1.5 border rounded-lg text-sm bg-transparent outline-none focus:ring-2 focus:ring-blue-500 ${
                      checkoutErrors.other_charges ? "border-rose-500 ring-rose-500/20" : "border-slate-200 dark:border-slate-800"
                    }`}
                  />
                </div>
                <FormFieldError error={checkoutErrors.other_charges} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Adjustments Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Minibar beverages"
                  value={otherChargesNote}
                  onChange={(e) => setOtherChargesNote(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-lg text-sm bg-transparent outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Discount Amount (Rs.)</label>
              <div className="relative max-w-xs">
                <span className="absolute left-2.5 top-2 text-xs text-slate-400">Rs.</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={discount}
                  onChange={(e) => {
                    setDiscount(e.target.value);
                    if (checkoutErrors.discount) {
                      setCheckoutErrors((prev) => {
                        const { discount, ...rest } = prev;
                        return rest;
                      });
                    }
                  }}
                  className={`w-full pl-9 pr-3 py-1.5 border rounded-lg text-sm bg-transparent outline-none focus:ring-2 focus:ring-blue-500 ${
                    checkoutErrors.discount ? "border-rose-500 ring-rose-500/20" : "border-slate-200 dark:border-slate-800"
                  }`}
                />
              </div>
              <FormFieldError error={checkoutErrors.discount} />
            </div>
          </div>
        </div>

        {/* Payment & Checkout Operations panel */}
        <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-xl shadow-sm h-fit space-y-5">
          <h3 className="font-semibold text-base text-slate-800 dark:text-slate-100 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
            <CreditCard className="h-5 w-5 text-emerald-600" />
            Consolidated Ledger
          </h3>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between items-center text-slate-500">
              <span>Room Total:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">Rs. {room_charges.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center text-slate-500">
              <span>Food Total:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">Rs. {totalFoodCharges.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center text-slate-500">
              <span>Other Extras:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">Rs. {parsedOtherCharges.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center text-slate-500">
              <span>Discounts:</span>
              <span className="font-semibold text-rose-500">-Rs. {parsedDiscount.toFixed(2)}</span>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-3 mt-3 flex justify-between items-center text-base font-bold text-slate-800 dark:text-slate-100">
              <span>Grand Total:</span>
              <span>Rs. {grandTotal.toFixed(2)}</span>
            </div>

            <div className="flex justify-between items-center text-slate-500 pt-1">
              <span>Advance Paid:</span>
              <span className="font-semibold text-blue-600 dark:text-blue-400">Rs. {advancePaid.toFixed(2)}</span>
            </div>

            {refundDue > 0 ? (
              <div className="flex justify-between items-center pt-2 border-t border-emerald-100 dark:border-emerald-950 text-emerald-600 dark:text-emerald-400 font-bold">
                <span>Refund Due to Guest:</span>
                <span>Rs. {refundDue.toFixed(2)}</span>
              </div>
            ) : (
              <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-slate-800 font-bold text-emerald-600 dark:text-emerald-400">
                <span>Balance Due from Guest:</span>
                <span>Rs. {balanceDue.toFixed(2)}</span>
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-4">
            <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Payment Transaction</span>
            
            <div>
              <label className="block text-xs text-slate-500 mb-1">Method Selector</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-950 text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="cash">Cash Payment</option>
                <option value="card">Credit/Debit Card</option>
                <option value="qr">QR Code Pay</option>
                <option value="transfer">Bank Wire Transfer</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-500 mb-1">Receipt Reference #</label>
              <input
                type="text"
                placeholder="e.g. TXN99827161"
                value={referenceNumber}
                onChange={(e) => {
                  setReferenceNumber(e.target.value);
                  if (checkoutErrors.reference_number) {
                    setCheckoutErrors((prev) => {
                      const { reference_number, ...rest } = prev;
                      return rest;
                    });
                  }
                }}
                className={`w-full px-3 py-1.5 border rounded-lg text-xs bg-transparent outline-none focus:ring-2 focus:ring-blue-500 ${
                  checkoutErrors.reference_number ? "border-rose-500 ring-rose-500/20" : "border-slate-200 dark:border-slate-800"
                }`}
              />
              <FormFieldError error={checkoutErrors.reference_number} />
            </div>
          </div>

          <button
            onClick={handleCheckout}
            disabled={submitting}
            className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-semibold text-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {submitting ? "Processing checkout..." : "Settle & Process Checkout"}
          </button>
        </div>
      </div>
    </div>
  );
}
