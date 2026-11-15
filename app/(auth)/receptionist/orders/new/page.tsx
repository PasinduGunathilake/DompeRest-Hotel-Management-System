"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { 
  ArrowLeft, 
  ShoppingCart, 
  Plus, 
  Minus, 
  Utensils, 
  CheckCircle,
  AlertTriangle,
  Receipt,
  Coffee,
  Sparkles
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { foodOrderFormSchema, validateData } from "@/lib/validations";
import { FormFieldError } from "@/components/ui/form-error";

interface MenuItem {
  item_id: string;
  name: string;
  category: string;
  price: number | string;
  available: boolean;
}

function NewOrderForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const bookingId = searchParams.get("booking_id");
  const roomNumber = searchParams.get("room") || "Unknown";

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Category selection filter
  const [activeCategory, setActiveCategory] = useState("all");

  // Basket state: record mapping item_id to quantity
  const [basket, setBasket] = useState<Record<string, number>>({});
  const [dietaryNotes, setDietaryNotes] = useState("");
  const [orderErrors, setOrderErrors] = useState<Record<string, string | undefined>>({});

  useEffect(() => {
    fetchMenu();
  }, []);

  const fetchMenu = async () => {
    try {
      const res = await fetch("/api/kitchen/menu");
      if (res.ok) {
        const data = await res.json();
        // Only show available items for ordering
        setMenuItems(data.filter((item: MenuItem) => item.available));
      } else {
        setError("Failed to fetch menu items.");
      }
    } catch (err) {
      setError("Network error when loading menu.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateQuantity = (itemId: string, delta: number) => {
    setBasket((prev) => {
      const currentQty = prev[itemId] || 0;
      const nextQty = Math.max(0, currentQty + delta);
      
      const updated = { ...prev };
      if (nextQty === 0) {
        delete updated[itemId];
      } else {
        updated[itemId] = nextQty;
      }
      return updated;
    });
  };

  const handlePlaceOrder = async () => {
    const orderItems = Object.entries(basket).map(([itemId, qty]) => {
      const itemDetails = menuItems.find((i) => i.item_id === itemId);
      return {
        item_id: itemId,
        quantity: qty,
        price: parseFloat(String(itemDetails?.price || 0)),
      };
    });

    const validation = validateData(foodOrderFormSchema, {
      booking_id: bookingId || "",
      items: orderItems,
      dietary_notes: dietaryNotes,
    });

    if (!validation.success) {
      setOrderErrors(validation.errors);
      toast.error(validation.message);
      return;
    }
    setOrderErrors({});

    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/kitchen/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_id: bookingId,
          items: orderItems,
          dietary_notes: dietaryNotes.trim() || undefined,
        }),
      });

      if (res.ok) {
        setSuccess(true);
        setBasket({});
        setDietaryNotes("");
        toast.success("Food order successfully dispatched to the kitchen!");
      } else {
        const data = await res.json();
        const msg = data.error || "Failed to place food order.";
        setError(msg);
        toast.error(msg);
      }
    } catch (err) {
      toast.error("Network error placing order.");
    } finally {
      setSubmitting(false);
    }
  };

  // Compute stats
  const uniqueCategories = ["all", ...Array.from(new Set(menuItems.map((i) => i.category)))];
  
  const displayedItems = activeCategory === "all" 
    ? menuItems 
    : menuItems.filter((i) => i.category === activeCategory);

  const basketItemsCount = Object.values(basket).reduce((a, b) => a + b, 0);
  
  const basketTotal = Object.entries(basket).reduce((sum, [itemId, qty]) => {
    const item = menuItems.find((i) => i.item_id === itemId);
    return sum + (Number(item?.price || 0) * qty);
  }, 0);

  if (!bookingId) {
    return (
      <div className="bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900 p-6 rounded-xl text-red-700 dark:text-red-400 max-w-lg mx-auto mt-10">
        <h3 className="font-bold mb-2">Invalid Access</h3>
        <p>This page must be accessed with a valid Booking identifier context.</p>
        <button onClick={() => router.back()} className="mt-4 px-4 py-2 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 rounded-lg text-xs font-semibold">
          Go Back
        </button>
      </div>
    );
  }

  if (success) {
    return (
      <div className="max-w-md mx-auto mt-12 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-8 rounded-2xl shadow-xl text-center space-y-6">
        <div className="mx-auto h-12 w-12 rounded-full bg-emerald-50 dark:bg-emerald-950/20 flex items-center justify-center text-emerald-600">
          <CheckCircle className="h-8 w-8" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Order Placed</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Food service order successfully dispatched to the kitchen for Room {roomNumber}.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <button
            onClick={() => router.push("/receptionist")}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold text-sm transition-colors"
          >
            Return to Receptionist Desk
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Title Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
            Room Service Order
          </h2>
          <p className="text-slate-500 dark:text-slate-400">
            Placing food & drink request for Room <span className="font-bold text-slate-700 dark:text-slate-350">{roomNumber}</span>
          </p>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900 p-4 rounded-xl text-rose-700 dark:text-rose-400 text-sm flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Container Grid layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Menu Items Catalog Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Category Tabs list */}
          <div className="flex flex-wrap gap-2 pb-1 border-b border-slate-200 dark:border-slate-800">
            {uniqueCategories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                  activeCategory === cat
                    ? "bg-blue-600 text-white border-blue-500"
                    : "bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-50"
                }`}
              >
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
              </button>
            ))}
          </div>

          {/* Catalog items grid */}
          {loading ? (
            <div className="py-20 text-center text-slate-400">Loading order items...</div>
          ) : displayedItems.length === 0 ? (
            <div className="text-center py-20 text-slate-400 italic">No available items in this category.</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {displayedItems.map((item) => {
                const qty = basket[item.item_id] || 0;
                return (
                  <div
                    key={item.item_id}
                    className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm flex justify-between items-center hover:shadow-md transition-shadow"
                  >
                    <div>
                      <h4 className="font-bold text-slate-800 dark:text-slate-100">{item.name}</h4>
                      <span className="text-[10px] bg-slate-100 dark:bg-slate-900 text-slate-500 px-2 py-0.5 rounded font-semibold">
                        {item.category}
                      </span>
                      <p className="font-mono font-bold text-sm text-slate-600 dark:text-slate-400 mt-2">
                        Rs. {Number(item.price || 0).toFixed(2)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {qty > 0 ? (
                        <>
                          <button
                            onClick={() => handleUpdateQuantity(item.item_id, -1)}
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-colors"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="w-6 text-center text-sm font-bold">{qty}</span>
                        </>
                      ) : null}
                      <button
                        onClick={() => handleUpdateQuantity(item.item_id, 1)}
                        className={`p-1.5 rounded-lg transition-colors ${
                          qty > 0
                            ? "bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
                            : "bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
                        }`}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Order Basket Summary Panel */}
        <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-xl shadow-sm h-fit space-y-4">
          <h3 className="font-bold text-base text-slate-800 dark:text-slate-100 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
            <ShoppingCart className="h-5 w-5 text-blue-600" />
            Order Basket
          </h3>

          {basketItemsCount === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400 italic">
              Basket is empty. Select items from the menu to build the room service order.
              {orderErrors.items && (
                <div className="mt-2">
                  <FormFieldError error={orderErrors.items} />
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="divide-y divide-slate-100 dark:divide-slate-900 max-h-56 overflow-y-auto">
                {Object.entries(basket).map(([itemId, qty]) => {
                  const item = menuItems.find((i) => i.item_id === itemId);
                  if (!item) return null;
                  return (
                    <div key={itemId} className="py-2.5 flex justify-between items-center text-xs">
                      <div>
                        <span className="font-semibold text-slate-700 dark:text-slate-350">{item.name}</span>
                        <p className="text-[10px] text-slate-400">
                          Rs. {Number(item.price || 0).toFixed(2)} each
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400 font-mono">x{qty}</span>
                        <span className="font-bold text-slate-850 dark:text-slate-200 font-mono">
                          Rs. {(Number(item.price || 0) * qty).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Dietary Requirements / Special Instructions
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Nut allergy, gluten-free, extra spicy..."
                  value={dietaryNotes}
                  onChange={(e) => {
                    setDietaryNotes(e.target.value);
                    if (orderErrors.dietary_notes) {
                      setOrderErrors(prev => {
                        const { dietary_notes, ...rest } = prev;
                        return rest;
                      });
                    }
                  }}
                  className={`w-full px-3 py-2 border rounded-lg text-xs bg-transparent outline-none resize-none focus:ring-2 focus:ring-blue-500 ${
                    orderErrors.dietary_notes ? "border-rose-500 ring-rose-500/20" : "border-slate-200 dark:border-slate-800"
                  }`}
                />
                <FormFieldError error={orderErrors.dietary_notes} />
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-3 flex justify-between items-center text-base font-bold text-slate-850 dark:text-slate-100">
                <span>Total:</span>
                <span className="text-blue-600 dark:text-blue-400">Rs. {basketTotal.toFixed(2)}</span>
              </div>

              <button
                onClick={handlePlaceOrder}
                disabled={submitting}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {submitting ? "Submitting Request..." : "Dispatch Order to Kitchen"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function NewOrderPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-slate-400">Initializing ordering portal...</div>}>
      <NewOrderForm />
    </Suspense>
  );
}
