"use client";

import { useEffect, useState } from "react";
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Check, 
  X, 
  Coffee, 
  PlusCircle, 
  AlertTriangle, 
  CheckCircle,
  Eye,
  EyeOff,
  ChevronLeft,
  DollarSign
} from "lucide-react";
import Link from "next/link";
import { menuItemSchema, validateData } from "@/lib/validations";
import { FormFieldError } from "@/components/ui/form-error";

interface MenuItem {
  item_id: string;
  name: string;
  category: string;
  price: number | string;
  available: boolean;
}

export default function MenuManager() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  // Form Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    category: "Main Course",
    price: "",
    available: true
  });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});

  // Categories definition
  const categories = [
    "Starter",
    "Main Course",
    "Dessert",
    "Beverage",
    "Sides",
    "Soup",
    "Salad"
  ];

  useEffect(() => {
    fetchMenuItems();
  }, []);

  const fetchMenuItems = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/kitchen/menu");
      if (res.ok) {
        const data = await res.json();
        setItems(data);
      } else {
        setError("Failed to load menu items.");
      }
    } catch (err) {
      setError("Network error when loading menu catalog.");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddModal = () => {
    setEditingItem(null);
    setFormData({
      name: "",
      category: "Main Course",
      price: "",
      available: true
    });
    setFieldErrors({});
    setError("");
    setSuccess("");
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: MenuItem) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      category: item.category,
      price: item.price !== undefined && item.price !== null ? item.price.toString() : "",
      available: item.available
    });
    setFieldErrors({});
    setError("");
    setSuccess("");
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const validation = validateData(menuItemSchema, formData);
    if (!validation.success) {
      setFieldErrors(validation.errors);
      setError(validation.message);
      return;
    }

    setFieldErrors({});
    setFormSubmitting(true);

    try {
      const isEditing = !!editingItem;
      const url = "/api/kitchen/menu";
      const method = isEditing ? "PUT" : "POST";
      const payload = isEditing 
        ? { item_id: editingItem.item_id, ...validation.data }
        : validation.data;

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setSuccess(
          isEditing 
            ? `Successfully updated "${formData.name}"`
            : `Successfully created "${formData.name}"`
        );
        setIsModalOpen(false);
        fetchMenuItems();
      } else {
        const data = await res.json();
        setError(data.error || "Failed to save menu item.");
      }
    } catch (err) {
      setError("Network error saving menu item.");
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleToggleAvailability = async (item: MenuItem) => {
    setError("");
    setSuccess("");
    const nextAvailable = !item.available;

    try {
      const res = await fetch("/api/kitchen/menu", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item_id: item.item_id,
          name: item.name,
          category: item.category,
          price: item.price,
          available: nextAvailable
        }),
      });

      if (res.ok) {
        setItems(
          items.map((i) => 
            i.item_id === item.item_id ? { ...i, available: nextAvailable } : i
          )
        );
        setSuccess(`"${item.name}" is now ${nextAvailable ? "Available" : "Sold Out"}`);
      } else {
        setError("Failed to toggle item availability.");
      }
    } catch (err) {
      setError("Network error updating item status.");
    }
  };

  const handleDeleteItem = async (item: MenuItem) => {
    if (!confirm(`Are you sure you want to delete "${item.name}"?`)) return;

    setError("");
    setSuccess("");

    try {
      const res = await fetch(`/api/kitchen/menu/${item.item_id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setSuccess(`Successfully deleted "${item.name}"`);
        fetchMenuItems();
      } else {
        const data = await res.json();
        setError(data.error || "Failed to delete menu item.");
      }
    } catch (err) {
      setError("Network error deleting menu item.");
    }
  };

  // Filter items
  const filteredItems = items.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* Header and navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/kitchen"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:bg-slate-50 transition-colors"
            title="Back to Order Board"
          >
            <ChevronLeft className="h-4 w-4" />
          </Link>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Menu Catalog Manager</h2>
            <p className="text-slate-500 dark:text-slate-400">Add, edit, and toggle availability of hotel food offerings.</p>
          </div>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors shadow-sm cursor-pointer border border-blue-500/30 shrink-0 self-start sm:self-center"
        >
          <Plus className="h-4 w-4" />
          Add Catalog Item
        </button>
      </div>

      {/* Global Alerts */}
      {error && (
        <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900 p-4 rounded-xl text-rose-700 dark:text-rose-400 text-sm flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900 p-4 rounded-xl text-emerald-700 dark:text-emerald-400 text-sm flex items-center gap-2 animate-pulse">
          <CheckCircle className="h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Search and Category Filter panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by item name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-transparent text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>

        <div className="flex gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-950 text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Catalog Table Card List */}
      {loading ? (
        <div className="py-20 text-center text-slate-400">Loading catalog database...</div>
      ) : filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-2xl">
          <Coffee className="h-10 w-10 text-slate-300 mb-2" />
          <p className="font-semibold text-sm">No items found</p>
          <p className="text-xs text-slate-500 mt-1">Get started by adding a food or drink item to the catalog.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                  <th className="px-6 py-4">Item Name</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Price</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-900 text-sm">
                {filteredItems.map((item) => (
                  <tr key={item.item_id} className="hover:bg-slate-50/30 dark:hover:bg-slate-900/20 transition-colors">
                    <td className="px-6 py-4 font-semibold text-slate-800 dark:text-slate-100">
                      {item.name}
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 rounded-lg text-xs font-semibold">
                        {item.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-mono font-bold text-slate-700 dark:text-slate-300">
                      Rs. {Number(item.price || 0).toFixed(2)}
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleToggleAvailability(item)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer transition-all ${
                          item.available 
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900"
                            : "bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-400 border-rose-200 dark:border-rose-900"
                        }`}
                        title="Click to toggle status"
                      >
                        {item.available ? (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            Available
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            Sold Out
                          </>
                        )}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleOpenEditModal(item)}
                          className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:bg-slate-50 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                          title="Edit Item"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteItem(item)}
                          className="p-2 rounded-lg border border-rose-200 dark:border-rose-950 bg-white dark:bg-slate-950 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors"
                          title="Delete Item"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modern Modal Dialog Backdrop */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 max-w-md w-full rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                {editingItem ? "Edit Catalog Item" : "Add Catalog Item"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleFormSubmit} noValidate className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Item Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Club Sandwich"
                  value={formData.name}
                  onChange={(e) => {
                    setFormData({ ...formData, name: e.target.value });
                    if (fieldErrors.name) setFieldErrors(prev => ({ ...prev, name: undefined }));
                  }}
                  className={`w-full px-3 py-2 border rounded-lg text-sm bg-transparent outline-none focus:ring-2 focus:ring-blue-500 ${
                    fieldErrors.name ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                  }`}
                />
                <FormFieldError error={fieldErrors.name} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Category <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => {
                      setFormData({ ...formData, category: e.target.value });
                      if (fieldErrors.category) setFieldErrors(prev => ({ ...prev, category: undefined }));
                    }}
                    className={`w-full px-3 py-2 border rounded-lg text-sm bg-white dark:bg-slate-950 focus:ring-2 focus:ring-blue-500 outline-none ${
                      fieldErrors.category ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <FormFieldError error={fieldErrors.category} />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Price (Rs.) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-2.5 text-xs text-slate-400 font-mono">Rs.</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="9.99"
                      value={formData.price}
                      onChange={(e) => {
                        setFormData({ ...formData, price: e.target.value });
                        if (fieldErrors.price) setFieldErrors(prev => ({ ...prev, price: undefined }));
                      }}
                      className={`w-full pl-9 pr-3 py-2 border rounded-lg text-sm bg-transparent outline-none focus:ring-2 focus:ring-blue-500 ${
                        fieldErrors.price ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                      }`}
                    />
                  </div>
                  <FormFieldError error={fieldErrors.price} />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="available-checkbox"
                  checked={formData.available}
                  onChange={(e) => setFormData({ ...formData, available: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="available-checkbox" className="text-xs font-semibold text-slate-650 dark:text-slate-300">
                  Item is Available for Orders
                </label>
              </div>

              {/* Modal Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 rounded-xl text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {formSubmitting ? "Saving..." : "Save Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
