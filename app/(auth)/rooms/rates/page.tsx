"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, Edit, Save, X, PlusCircle, Check, DollarSign, Calendar } from "lucide-react";
import { roomRateSchema, validateData } from "@/lib/validations";
import { FormFieldError } from "@/components/ui/form-error";

interface RoomRate {
  rate_id: string;
  room_type: string;
  rate_name: string;
  price: number | string;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
}

export default function RoomRatesPage() {
  const [rates, setRates] = useState<RoomRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Form states
  const [roomType, setRoomType] = useState("Standard");
  const [rateName, setRateName] = useState("");
  const [price, setPrice] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});

  // Editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editType, setEditType] = useState("Standard");
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editStartDate, setEditStartDate] = useState("");
  const [editEndDate, setEditEndDate] = useState("");
  const [editActive, setEditActive] = useState(true);
  const [editErrors, setEditErrors] = useState<Record<string, string | undefined>>({});

  useEffect(() => {
    fetchRates();
  }, []);

  const fetchRates = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/rates");
      if (res.ok) {
        const data = await res.json();
        setRates(data);
      } else {
        setError("Failed to load rates.");
      }
    } catch (err) {
      setError("Network error loading rates.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const validation = validateData(roomRateSchema, {
      room_type: roomType,
      rate_name: rateName,
      price,
      start_date: startDate || undefined,
      end_date: endDate || undefined,
      is_active: true,
    });

    if (!validation.success) {
      setFieldErrors(validation.errors);
      setError(validation.message);
      return;
    }

    setFieldErrors({});

    try {
      const res = await fetch("/api/rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          room_type: validation.data.room_type,
          rate_name: validation.data.rate_name,
          price: validation.data.price,
          start_date: validation.data.start_date || null,
          end_date: validation.data.end_date || null,
        }),
      });

      if (res.ok) {
        setSuccess("Pricing rate added successfully!");
        setRateName("");
        setPrice("");
        setStartDate("");
        setEndDate("");
        setFieldErrors({});
        fetchRates();
      } else {
        const data = await res.json();
        setError(data.error || "Failed to add rate.");
      }
    } catch (err) {
      setError("Network error adding rate.");
    }
  };

  const startEdit = (rate: RoomRate) => {
    setEditingId(rate.rate_id);
    setEditType(rate.room_type);
    setEditName(rate.rate_name);
    setEditPrice(rate.price !== undefined && rate.price !== null ? rate.price.toString() : "");
    setEditStartDate(rate.start_date ? rate.start_date.split("T")[0] : "");
    setEditEndDate(rate.end_date ? rate.end_date.split("T")[0] : "");
    setEditActive(rate.is_active);
    setEditErrors({});
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditErrors({});
  };

  const handleUpdateRate = async (id: string) => {
    setError("");
    setSuccess("");

    const validation = validateData(roomRateSchema, {
      room_type: editType,
      rate_name: editName,
      price: editPrice,
      start_date: editStartDate || undefined,
      end_date: editEndDate || undefined,
      is_active: editActive,
    });

    if (!validation.success) {
      setEditErrors(validation.errors);
      setError(validation.message);
      return;
    }

    setEditErrors({});

    try {
      const res = await fetch(`/api/rates/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          room_type: validation.data.room_type,
          rate_name: validation.data.rate_name,
          price: validation.data.price,
          start_date: validation.data.start_date || null,
          end_date: validation.data.end_date || null,
          is_active: validation.data.is_active,
        }),
      });

      if (res.ok) {
        setSuccess("Pricing rate updated successfully!");
        setEditingId(null);
        setEditErrors({});
        fetchRates();
      } else {
        const data = await res.json();
        setError(data.error || "Failed to update rate.");
      }
    } catch (err) {
      setError("Network error updating rate.");
    }
  };

  const handleDeleteRate = async (id: string) => {
    if (!confirm("Are you sure you want to delete this pricing rate?")) return;

    setError("");
    setSuccess("");

    try {
      const res = await fetch(`/api/rates/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setSuccess("Pricing rate deleted successfully.");
        fetchRates();
      } else {
        const data = await res.json();
        setError(data.error || "Failed to delete rate.");
      }
    } catch (err) {
      setError("Network error deleting rate.");
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "Base Rate (Always)";
    return new Date(dateStr).toLocaleDateString([], {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Room Pricing Rates</h2>
        <p className="text-slate-500 dark:text-slate-400">Configure base pricing models and seasonal date-range rate modifiers.</p>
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
        {/* Rate Creation Form */}
        <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-xl shadow-sm h-fit">
          <h3 className="font-semibold text-lg text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
            <PlusCircle className="h-5 w-5 text-blue-600" />
            Add New Room Rate
          </h3>

          <form onSubmit={handleCreateRate} noValidate className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Room Type</label>
              <select
                value={roomType}
                onChange={(e) => setRoomType(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-950 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm text-slate-800 dark:text-slate-200"
              >
                <option value="Standard">Standard</option>
                <option value="Deluxe">Deluxe</option>
                <option value="Suite">Suite</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Rate Name *</label>
              <input
                type="text"
                placeholder="e.g. Summer Special"
                value={rateName}
                onChange={(e) => {
                  setRateName(e.target.value);
                  if (fieldErrors.rate_name) setFieldErrors(prev => ({ ...prev, rate_name: undefined }));
                }}
                className={`w-full px-3 py-2 border rounded-lg bg-transparent focus:ring-2 focus:ring-blue-500 outline-none text-sm ${
                  fieldErrors.rate_name ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                }`}
              />
              <FormFieldError error={fieldErrors.rate_name} />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Price per Night (Rs.) *</label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs text-slate-400">Rs.</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={price}
                  onChange={(e) => {
                    setPrice(e.target.value);
                    if (fieldErrors.price) setFieldErrors(prev => ({ ...prev, price: undefined }));
                  }}
                  className={`w-full pl-9 pr-3 py-2 border rounded-lg bg-transparent focus:ring-2 focus:ring-blue-500 outline-none text-sm ${
                    fieldErrors.price ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                  }`}
                />
              </div>
              <FormFieldError error={fieldErrors.price} />
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
              <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Optional Date Window</span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      if (fieldErrors.end_date) setFieldErrors(prev => ({ ...prev, end_date: undefined }));
                    }}
                    className="w-full px-2 py-1.5 border border-slate-200 dark:border-slate-800 rounded-lg bg-transparent outline-none text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      if (fieldErrors.end_date) setFieldErrors(prev => ({ ...prev, end_date: undefined }));
                    }}
                    className={`w-full px-2 py-1.5 border rounded-lg bg-transparent outline-none text-xs ${
                      fieldErrors.end_date ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                    }`}
                  />
                </div>
              </div>
              <FormFieldError error={fieldErrors.end_date} />
            </div>

            <button
              type="submit"
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium text-sm transition-colors mt-4"
            >
              Add Pricing Rate
            </button>
          </form>
        </div>

        {/* Room Rates Table Card */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden flex flex-col h-[550px]">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-950">
            <h3 className="font-semibold text-slate-800 dark:text-slate-200">Configured Room Rates</h3>
            <span className="text-xs text-slate-500">{rates.length} Rates</span>
          </div>

          <div className="flex-1 overflow-auto">
            {loading ? (
              <div className="flex justify-center items-center h-full text-slate-400">Loading pricing rates...</div>
            ) : rates.length === 0 ? (
              <div className="flex justify-center items-center h-full text-slate-400">No pricing rates configured.</div>
            ) : (
              <table className="w-full text-left text-sm border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800 sticky top-0">
                  <tr>
                    <th className="p-4">Rate Name</th>
                    <th className="p-4">Room Type</th>
                    <th className="p-4">Price / Night</th>
                    <th className="p-4">Date Bounds</th>
                    <th className="p-4 text-center">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
                  {rates.map((rate) => {
                    const isEditing = editingId === rate.rate_id;

                    return (
                      <tr key={rate.rate_id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/20">
                        <td className="p-4 font-semibold text-slate-950 dark:text-slate-100">
                          {isEditing ? (
                            <div>
                              <input
                                type="text"
                                value={editName}
                                onChange={(e) => {
                                  setEditName(e.target.value);
                                  if (editErrors.rate_name) setEditErrors(prev => ({ ...prev, rate_name: undefined }));
                                }}
                                className={`w-full px-2 py-1 border rounded bg-transparent focus:ring-2 focus:ring-blue-500 outline-none text-sm font-semibold ${
                                  editErrors.rate_name ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                                }`}
                              />
                              <FormFieldError error={editErrors.rate_name} />
                            </div>
                          ) : (
                            rate.rate_name
                          )}
                        </td>
                        <td className="p-4">
                          {isEditing ? (
                            <select
                              value={editType}
                              onChange={(e) => setEditType(e.target.value)}
                              className="px-2 py-1 border border-slate-200 dark:border-slate-800 rounded bg-white dark:bg-slate-950 focus:ring-2 focus:ring-blue-500 outline-none text-sm text-slate-800 dark:text-slate-200"
                            >
                              <option value="Standard">Standard</option>
                              <option value="Deluxe">Deluxe</option>
                              <option value="Suite">Suite</option>
                            </select>
                          ) : (
                            rate.room_type
                          )}
                        </td>
                        <td className="p-4 font-medium">
                          {isEditing ? (
                            <div>
                              <div className="relative">
                                <span className="absolute left-1.5 top-1.5 text-xs text-slate-400">Rs.</span>
                                <input
                                  type="number"
                                  step="0.01"
                                  value={editPrice}
                                  onChange={(e) => {
                                    setEditPrice(e.target.value);
                                    if (editErrors.price) setEditErrors(prev => ({ ...prev, price: undefined }));
                                  }}
                                  className={`w-28 pl-7 pr-1 py-1 border rounded bg-transparent focus:ring-2 focus:ring-blue-500 outline-none text-sm ${
                                    editErrors.price ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                                  }`}
                                />
                              </div>
                              <FormFieldError error={editErrors.price} />
                            </div>
                          ) : (
                            `Rs. ${Number(rate.price || 0).toFixed(2)}`
                          )}
                        </td>
                        <td className="p-4 text-xs text-slate-600 dark:text-slate-400">
                          {isEditing ? (
                            <div>
                              <div className="flex gap-1 items-center">
                                <input
                                  type="date"
                                  value={editStartDate}
                                  onChange={(e) => {
                                    setEditStartDate(e.target.value);
                                    if (editErrors.end_date) setEditErrors(prev => ({ ...prev, end_date: undefined }));
                                  }}
                                  className="px-1 py-0.5 border border-slate-200 dark:border-slate-800 rounded bg-transparent text-xs"
                                />
                                <span>to</span>
                                <input
                                  type="date"
                                  value={editEndDate}
                                  onChange={(e) => {
                                    setEditEndDate(e.target.value);
                                    if (editErrors.end_date) setEditErrors(prev => ({ ...prev, end_date: undefined }));
                                  }}
                                  className={`px-1 py-0.5 border rounded bg-transparent text-xs ${
                                    editErrors.end_date ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                                  }`}
                                />
                              </div>
                              <FormFieldError error={editErrors.end_date} />
                            </div>
                          ) : rate.start_date || rate.end_date ? (
                            <div className="flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5 text-slate-400" />
                              <span>
                                {formatDate(rate.start_date)} - {formatDate(rate.end_date)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">Always Active</span>
                          )}
                        </td>
                        <td className="p-4 text-center">
                          {isEditing ? (
                            <input
                              type="checkbox"
                              checked={editActive}
                              onChange={(e) => setEditActive(e.target.checked)}
                              className="rounded border-slate-200 text-blue-600 focus:ring-blue-500 h-4 w-4"
                            />
                          ) : (
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${
                                rate.is_active
                                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400"
                                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                              }`}
                            >
                              {rate.is_active ? "Active" : "Inactive"}
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-right">
                          {isEditing ? (
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => handleUpdateRate(rate.rate_id)}
                                className="p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 rounded"
                                title="Save"
                              >
                                <Save className="h-4 w-4" />
                              </button>
                              <button
                                onClick={cancelEdit}
                                className="p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 rounded"
                                title="Cancel"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => startEdit(rate)}
                                className="p-1 text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-900 rounded"
                                title="Edit"
                              >
                                <Edit className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteRate(rate.rate_id)}
                                className="p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded"
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
