"use client";

import { useEffect, useState } from "react";
import { 
  Warehouse, 
  AlertTriangle, 
  ArrowUpRight, 
  ArrowDownRight, 
  Plus, 
  RefreshCw, 
  Phone, 
  User, 
  Info,
  CheckCircle,
  X,
  Package,
  Layers,
  FileText,
  Search,
  Truck,
  UserPlus,
  Trash2,
  ArrowRightLeft,
  ShieldAlert
} from "lucide-react";
import Link from "next/link";
import {
  createInventoryItemSchema,
  stockAdjustSchema,
  createSupplierSchema,
  validateData,
} from "@/lib/validations";
import { FormFieldError } from "@/components/ui/form-error";


interface Supplier {
  supplier_id: string;
  name: string;
  contact: string;
}

interface InventoryItem {
  item_id: string;
  name: string;
  stock_qty: number;
  reorder_level: number;
  supplier: Supplier;
}

export default function InventoryDashboard() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "low" | "okay"

  // Quick Action Modal states
  const [isRestockModalOpen, setIsRestockModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  
  // Quick row adjustment states
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [restockQty, setRestockQty] = useState("");
  const [consumeQty, setConsumeQty] = useState("");
  const [adjustingItemId, setAdjustingItemId] = useState<string | null>(null);
  const [adjustingAction, setAdjustingAction] = useState<"restock" | "consume" | null>(null);

  // Create form state
  const [newItemData, setNewItemData] = useState({
    name: "",
    stock_qty: "",
    reorder_level: "",
    supplier_id: ""
  });

  // Add Supplier form state
  const [newSupplierData, setNewSupplierData] = useState({
    name: "",
    contact: ""
  });
  const [supplierSubmitting, setSupplierSubmitting] = useState(false);
  const [supplierErrors, setSupplierErrors] = useState<Record<string, string | undefined>>({});
  const [createItemErrors, setCreateItemErrors] = useState<Record<string, string | undefined>>({});
  const [restockError, setRestockError] = useState("");

  // Delete supplier conflict resolution state
  const [deleteConflict, setDeleteConflict] = useState<{
    supplierId: string;
    supplierName: string;
    linkedCount: number;
    linkedItems: string[];
  } | null>(null);
  const [reassignTargetId, setReassignTargetId] = useState("");
  const [deleteResolving, setDeleteResolving] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchInventoryData();
    fetchSuppliers();
  }, []);

  const fetchInventoryData = async () => {
    try {
      const res = await fetch("/api/inventory");
      if (res.ok) {
        const data = await res.json();
        setItems(data);
      } else {
        const errData = await res.json().catch(() => null);
        setError(errData?.error || "Failed to fetch inventory items.");
      }
    } catch (err) {
      setError("Network error when loading inventory.");
    } finally {
      setLoading(false);
    }
  };

  const fetchSuppliers = async () => {
    try {
      const res = await fetch("/api/inventory/suppliers");
      if (res.ok) {
        const data = await res.json();
        setSuppliers(data);
        if (data.length > 0) {
          setNewItemData(prev => ({ ...prev, supplier_id: data[0].supplier_id }));
        }
      }
    } catch (err) {
      console.error("Failed to load suppliers list:", err);
    }
  };

  // Quick Restock or Consume inline execution
  const handleQuickAdjust = async (itemId: string, action: "restock" | "consume", quantity: number) => {
    if (isNaN(quantity) || quantity <= 0) {
      setError("Please enter a valid positive quantity.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const payload = action === "restock" 
        ? { action: "restock", item_id: itemId, quantityToAdd: quantity }
        : { action: "consume", item_id: itemId, quantityToConsume: quantity };

      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const updated = await res.json();
        setItems(items.map(item => item.item_id === itemId ? updated : item));
        setSuccess(
          action === "restock"
            ? `Restocked ${quantity} units of "${updated.name}"`
            : `Consumed ${quantity} units of "${updated.name}"`
        );
        // Clear adjustments
        setAdjustingItemId(null);
        setAdjustingAction(null);
        setRestockQty("");
        setConsumeQty("");
      } else {
        const errData = await res.json();
        setError(errData.error || "Failed to adjust stock level.");
      }
    } catch (err) {
      setError("Network error adjusting stock level.");
    } finally {
      setSubmitting(false);
    }
  };

  // Create new inventory item execution
  const handleCreateItemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const validation = validateData(createInventoryItemSchema, {
      name: newItemData.name,
      stock_qty: newItemData.stock_qty,
      reorder_level: newItemData.reorder_level,
      supplier_id: newItemData.supplier_id,
    });

    if (!validation.success) {
      setCreateItemErrors(validation.errors);
      setError(validation.message);
      return;
    }

    setCreateItemErrors({});
    setSubmitting(true);

    try {
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          name: validation.data.name,
          stock_qty: validation.data.stock_qty,
          reorder_level: validation.data.reorder_level,
          supplier_id: validation.data.supplier_id
        })
      });

      if (res.ok) {
        const created = await res.json();
        setSuccess(`Successfully added inventory item: "${created.name}"`);
        setIsCreateModalOpen(false);
        setCreateItemErrors({});
        setNewItemData({
          name: "",
          stock_qty: "",
          reorder_level: "",
          supplier_id: suppliers[0]?.supplier_id || ""
        });
        fetchInventoryData();
      } else {
        const errData = await res.json();
        setError(errData.error || "Failed to create inventory item.");
      }
    } catch (err) {
      setError("Network error creating item.");
    } finally {
      setSubmitting(false);
    }
  };

  // Main restock form entry submit
  const handleRestockEntrySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    const validation = validateData(stockAdjustSchema, { quantity: restockQty });
    if (!validation.success) {
      setRestockError(validation.message);
      return;
    }
    setRestockError("");
    await handleQuickAdjust(selectedItem.item_id, "restock", validation.data.quantity);
    setIsRestockModalOpen(false);
  };

  // Create new supplier
  const handleCreateSupplierSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const validation = validateData(createSupplierSchema, newSupplierData);
    if (!validation.success) {
      setSupplierErrors(validation.errors);
      setError(validation.message);
      return;
    }

    setSupplierErrors({});
    setSupplierSubmitting(true);

    try {
      const res = await fetch("/api/inventory/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: validation.data.name,
          contact: validation.data.contact
        })
      });

      if (res.ok) {
        const created = await res.json();
        setSuccess(`Supplier "${created.name}" added successfully!`);
        setIsSupplierModalOpen(false);
        setSupplierErrors({});
        setNewSupplierData({ name: "", contact: "" });
        // Refresh suppliers and auto-select the new one
        const suppRes = await fetch("/api/inventory/suppliers");
        if (suppRes.ok) {
          const suppData = await suppRes.json();
          setSuppliers(suppData);
          setNewItemData(prev => ({ ...prev, supplier_id: created.supplier_id }));
        }
      } else {
        const errData = await res.json();
        setError(errData.error || "Failed to create supplier.");
      }
    } catch (err) {
      setError("Network error creating supplier.");
    } finally {
      setSupplierSubmitting(false);
    }
  };

  // Delete supplier — attempts delete, shows conflict modal if items are linked
  const handleDeleteSupplier = async (supplierId: string, supplierName: string) => {
    setError("");
    setSuccess("");

    try {
      const res = await fetch(`/api/inventory/suppliers?id=${supplierId}`, {
        method: "DELETE"
      });

      if (res.ok) {
        setSuccess(`Supplier "${supplierName}" has been removed.`);
        await refreshAfterSupplierChange(supplierId);
      } else {
        const errData = await res.json();
        // If conflict, show resolution modal instead of a plain error
        if (errData.conflict) {
          setDeleteConflict({
            supplierId: errData.supplierId,
            supplierName: errData.supplierName,
            linkedCount: errData.linkedCount,
            linkedItems: errData.linkedItems
          });
          // Pre-select first available supplier for reassignment
          const otherSuppliers = suppliers.filter(s => s.supplier_id !== supplierId);
          setReassignTargetId(otherSuppliers[0]?.supplier_id || "");
        } else {
          setError(errData.error || "Failed to remove supplier.");
        }
      }
    } catch (err) {
      setError("Network error removing supplier.");
    }
  };

  // Reassign linked items to another supplier, then delete
  const handleReassignAndDelete = async () => {
    if (!deleteConflict || !reassignTargetId) return;
    setDeleteResolving(true);
    setError("");

    try {
      const res = await fetch(
        `/api/inventory/suppliers?id=${deleteConflict.supplierId}&reassignTo=${reassignTargetId}`,
        { method: "DELETE" }
      );

      if (res.ok) {
        const targetName = suppliers.find(s => s.supplier_id === reassignTargetId)?.name;
        setSuccess(`"${deleteConflict.supplierName}" removed. ${deleteConflict.linkedCount} item(s) reassigned to "${targetName}".`);
        setDeleteConflict(null);
        await refreshAfterSupplierChange(deleteConflict.supplierId);
      } else {
        const errData = await res.json();
        setError(errData.error || "Reassignment failed.");
      }
    } catch (err) {
      setError("Network error during reassignment.");
    } finally {
      setDeleteResolving(false);
    }
  };

  // Force delete supplier and all its linked inventory items
  const handleForceDelete = async () => {
    if (!deleteConflict) return;
    setDeleteResolving(true);
    setError("");

    try {
      const res = await fetch(
        `/api/inventory/suppliers?id=${deleteConflict.supplierId}&forceDelete=true`,
        { method: "DELETE" }
      );

      if (res.ok) {
        setSuccess(`"${deleteConflict.supplierName}" and ${deleteConflict.linkedCount} linked item(s) have been permanently deleted.`);
        setDeleteConflict(null);
        await refreshAfterSupplierChange(deleteConflict.supplierId);
      } else {
        const errData = await res.json();
        setError(errData.error || "Force delete failed.");
      }
    } catch (err) {
      setError("Network error during deletion.");
    } finally {
      setDeleteResolving(false);
    }
  };

  // Shared refresh after any supplier delete/reassign
  const refreshAfterSupplierChange = async (deletedId: string) => {
    const suppRes = await fetch("/api/inventory/suppliers");
    if (suppRes.ok) {
      const suppData = await suppRes.json();
      setSuppliers(suppData);
      if (newItemData.supplier_id === deletedId) {
        setNewItemData(prev => ({ ...prev, supplier_id: suppData[0]?.supplier_id || "" }));
      }
    }
    fetchInventoryData();
  };

  // Filter list
  const filteredItems = items.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.supplier.name.toLowerCase().includes(searchQuery.toLowerCase());
    
    const isLow = item.stock_qty <= item.reorder_level;
    if (statusFilter === "low") return matchesSearch && isLow;
    if (statusFilter === "okay") return matchesSearch && !isLow;
    return matchesSearch;
  });

  // Calculate statistics
  const totalItems = items.length;
  const lowStockCount = items.filter(i => i.stock_qty <= i.reorder_level).length;
  const outOfStockCount = items.filter(i => i.stock_qty === 0).length;

  return (
    <div className="space-y-6">
      {/* Top Banner stats board */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 to-indigo-950 p-6 rounded-2xl text-white shadow-lg border border-indigo-900/30">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-500/20 rounded-xl border border-indigo-500/30">
            <Warehouse className="h-8 w-8 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Inventory Stock Manager</h2>
            <p className="text-indigo-200/70 text-sm mt-0.5">Monitor quantities, reorder points, and log supply restock entries.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-center">
            <span className="block text-[10px] text-indigo-200 font-medium uppercase tracking-wider">Total Items</span>
            <span className="text-xl font-bold text-indigo-300">{totalItems}</span>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-center ring-2 ring-amber-500/20">
            <span className="block text-[10px] text-amber-300 font-medium uppercase tracking-wider">Low Stock</span>
            <span className="text-xl font-bold text-amber-400">{lowStockCount}</span>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-center">
            <span className="block text-[10px] text-indigo-200 font-medium uppercase tracking-wider">Out of Stock</span>
            <span className="text-xl font-bold text-indigo-300">{outOfStockCount}</span>
          </div>

          <button
            onClick={() => {
              setLoading(true);
              fetchInventoryData();
            }}
            disabled={loading}
            className="p-3 bg-white/10 hover:bg-white/20 border border-white/10 text-white rounded-xl transition-colors disabled:opacity-50"
            title="Refresh inventory"
          >
            <RefreshCw className={`h-5 w-5 ${loading ? "animate-spin" : ""}`} />
          </button>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm inline-flex items-center gap-2 border border-indigo-500/30 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add New Stock
          </button>
        </div>
      </div>

      {/* Global Alert Notices */}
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

      {/* Filters & search panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search item or supplier..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-transparent text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>

        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-950 text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="all">All Levels</option>
            <option value="low">Low Stock Level Warning</option>
            <option value="okay">Safe Stock Level</option>
          </select>
        </div>
      </div>

      {/* Main Stock Table */}
      {loading ? (
        <div className="py-20 text-center text-slate-400">Loading stock database...</div>
      ) : filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-2xl">
          <Package className="h-10 w-10 text-slate-350 mb-2" />
          <p className="font-semibold text-sm">No items found</p>
          <p className="text-xs text-slate-500 mt-1">Get started by restocking or adding new items to database.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                  <th className="px-6 py-4">Stock Name</th>
                  <th className="px-6 py-4">Supplier & Contacts</th>
                  <th className="px-6 py-4">Current Stock</th>
                  <th className="px-6 py-4">Reorder Safety Level</th>
                  <th className="px-6 py-4">Status Indicator</th>
                  <th className="px-6 py-4 text-right">Quick Stock Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-900 text-sm">
                {filteredItems.map((item) => {
                  const isLow = item.stock_qty <= item.reorder_level;
                  const isOut = item.stock_qty === 0;

                  return (
                    <tr key={item.item_id} className={`hover:bg-slate-50/30 dark:hover:bg-slate-900/20 transition-colors ${
                      isLow ? "bg-amber-50/20 dark:bg-amber-950/5" : ""
                    }`}>
                      <td className="px-6 py-4 font-semibold text-slate-800 dark:text-slate-100">
                        {item.name}
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <span className="font-semibold text-xs text-slate-600 dark:text-slate-400">
                            {item.supplier.name}
                          </span>
                          <a 
                            href={`tel:${item.supplier.contact}`}
                            className="flex items-center gap-1 text-[10px] text-blue-500 hover:text-blue-600 font-semibold"
                          >
                            <Phone className="h-2.5 w-2.5" />
                            {item.supplier.contact}
                          </a>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-mono font-bold">
                        <span className={isLow ? "text-amber-600 dark:text-amber-400" : "text-slate-700 dark:text-slate-300"}>
                          {item.stock_qty}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono text-slate-550 dark:text-slate-450">
                        {item.reorder_level}
                      </td>
                      <td className="px-6 py-4">
                        {isOut ? (
                          <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-450 border-rose-200 dark:border-rose-900">
                            OUT OF STOCK
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-405 border-amber-200 dark:border-amber-900">
                            LOW STOCK ALERT
                          </span>
                        ) : (
                          <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-450 border-emerald-200 dark:border-emerald-900">
                            SAFE LEVEL
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {adjustingItemId === item.item_id && adjustingAction ? (
                            <div className="flex items-center gap-1.5 animate-in slide-in-from-right-3 duration-200">
                              <input
                                type="number"
                                min="1"
                                placeholder="Qty"
                                value={adjustingAction === "restock" ? restockQty : consumeQty}
                                onChange={(e) => {
                                  if (adjustingAction === "restock") setRestockQty(e.target.value);
                                  else setConsumeQty(e.target.value);
                                }}
                                className="w-16 px-1.5 py-1 text-xs border border-slate-200 dark:border-slate-800 rounded bg-transparent outline-none focus:ring-2 focus:ring-blue-500"
                                autoFocus
                              />
                              <button
                                onClick={() => {
                                  const qty = parseInt(adjustingAction === "restock" ? restockQty : consumeQty);
                                  handleQuickAdjust(item.item_id, adjustingAction, qty);
                                }}
                                disabled={submitting}
                                className="p-1 rounded bg-blue-600 text-white text-[10px] font-bold hover:bg-blue-700 transition-colors disabled:opacity-50"
                              >
                                Go
                              </button>
                              <button
                                onClick={() => {
                                  setAdjustingItemId(null);
                                  setAdjustingAction(null);
                                }}
                                className="p-1 rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-50 text-slate-500 text-[10px]"
                              >
                                Esc
                              </button>
                            </div>
                          ) : (
                            <>
                              <button
                                onClick={() => {
                                  setAdjustingItemId(item.item_id);
                                  setAdjustingAction("restock");
                                  setRestockQty("");
                                }}
                                className="px-2 py-1.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-450 border border-emerald-250 dark:border-emerald-900 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <ArrowUpRight className="h-3 w-3" />
                                Restock (+)
                              </button>
                              <button
                                onClick={() => {
                                  setAdjustingItemId(item.item_id);
                                  setAdjustingAction("consume");
                                  setConsumeQty("");
                                }}
                                className="px-2 py-1.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 text-rose-700 dark:text-rose-450 border border-rose-250 dark:border-rose-900 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <ArrowDownRight className="h-3 w-3" />
                                Consume (-)
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedItem(item);
                                  setRestockQty("");
                                  setIsRestockModalOpen(true);
                                }}
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 text-slate-500"
                                title="Supplier Restock Form"
                              >
                                <FileText className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Supplier Restock Form Modal */}
      {isRestockModalOpen && selectedItem && (
        <div className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 max-w-md w-full rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                Log Restock Entry
              </h3>
              <button
                onClick={() => setIsRestockModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleRestockEntrySubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Item to Restock</label>
                <p className="text-sm font-bold text-slate-850 dark:text-slate-200">{selectedItem.name}</p>
              </div>

              {/* Supplier Reference Info Box */}
              <div className="p-3 bg-blue-50/50 dark:bg-blue-950/10 border border-blue-100/50 dark:border-blue-900/30 rounded-xl space-y-2">
                <span className="block text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider flex items-center gap-1">
                  <Info className="h-3 w-3" />
                  Supplier Reference Link
                </span>
                <div className="text-xs text-slate-650 dark:text-slate-350 space-y-1">
                  <p className="font-semibold">{selectedItem.supplier.name}</p>
                  <a 
                    href={`tel:${selectedItem.supplier.contact}`}
                    className="flex items-center gap-1.5 text-blue-500 hover:underline font-bold mt-1"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Call Vendor: {selectedItem.supplier.contact}
                  </a>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Quantity to Add <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  placeholder="e.g. 20"
                  value={restockQty}
                  onChange={(e) => {
                    setRestockQty(e.target.value);
                    if (restockError) setRestockError("");
                  }}
                  className={`w-full px-3 py-2 border rounded-lg text-sm bg-transparent outline-none focus:ring-2 focus:ring-blue-500 ${
                    restockError ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                  }`}
                />
                <FormFieldError error={restockError} />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsRestockModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {submitting ? "Logging..." : "Log Restock Entry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add New Stock Item Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 max-w-md w-full rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                Add New Catalog Stock
              </h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleCreateItemSubmit} noValidate className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Item Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Toiletries Kits"
                  value={newItemData.name}
                  onChange={(e) => {
                    setNewItemData({ ...newItemData, name: e.target.value });
                    if (createItemErrors.name) setCreateItemErrors(prev => ({ ...prev, name: undefined }));
                  }}
                  className={`w-full px-3 py-2 border rounded-lg text-sm bg-transparent outline-none focus:ring-2 focus:ring-blue-500 ${
                    createItemErrors.name ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                  }`}
                />
                <FormFieldError error={createItemErrors.name} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Initial Stock <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="100"
                    value={newItemData.stock_qty}
                    onChange={(e) => {
                      setNewItemData({ ...newItemData, stock_qty: e.target.value });
                      if (createItemErrors.stock_qty) setCreateItemErrors(prev => ({ ...prev, stock_qty: undefined }));
                    }}
                    className={`w-full px-3 py-2 border rounded-lg text-sm bg-transparent outline-none focus:ring-2 focus:ring-blue-500 ${
                      createItemErrors.stock_qty ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                    }`}
                  />
                  <FormFieldError error={createItemErrors.stock_qty} />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Reorder Point <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="15"
                    value={newItemData.reorder_level}
                    onChange={(e) => {
                      setNewItemData({ ...newItemData, reorder_level: e.target.value });
                      if (createItemErrors.reorder_level) setCreateItemErrors(prev => ({ ...prev, reorder_level: undefined }));
                    }}
                    className={`w-full px-3 py-2 border rounded-lg text-sm bg-transparent outline-none focus:ring-2 focus:ring-blue-500 ${
                      createItemErrors.reorder_level ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                    }`}
                  />
                  <FormFieldError error={createItemErrors.reorder_level} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Linked Supplier <span className="text-rose-500">*</span>
                </label>
                {suppliers.length === 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs text-rose-500 italic">No suppliers found in database.</p>
                    <button
                      type="button"
                      onClick={() => setIsSupplierModalOpen(true)}
                      className="w-full px-3 py-2 border-2 border-dashed border-indigo-300 dark:border-indigo-800 rounded-lg text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Add Your First Supplier
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="flex gap-2">
                      <select
                        value={newItemData.supplier_id}
                        onChange={(e) => {
                          setNewItemData({ ...newItemData, supplier_id: e.target.value });
                          if (createItemErrors.supplier_id) setCreateItemErrors(prev => ({ ...prev, supplier_id: undefined }));
                        }}
                        className={`flex-1 px-3 py-2 border rounded-lg text-sm bg-white dark:bg-slate-950 focus:ring-2 focus:ring-blue-500 outline-none ${
                          createItemErrors.supplier_id ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                        }`}
                      >
                        {suppliers.map((s) => (
                          <option key={s.supplier_id} value={s.supplier_id}>{s.name} ({s.contact})</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => setIsSupplierModalOpen(true)}
                        className="px-2.5 py-2 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/20 dark:hover:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-lg text-indigo-600 dark:text-indigo-400 transition-colors cursor-pointer"
                        title="Add new supplier"
                      >
                        <UserPlus className="h-4 w-4" />
                      </button>
                    </div>
                    <FormFieldError error={createItemErrors.supplier_id} />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || suppliers.length === 0}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {submitting ? "Adding..." : "Add Stock Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add New Supplier Modal */}
      {isSupplierModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 max-w-md w-full rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-50 dark:bg-indigo-950/30 rounded-lg border border-indigo-100 dark:border-indigo-900">
                  <Truck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                </div>
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                  Add New Supplier
                </h3>
              </div>
              <button
                onClick={() => {
                  setIsSupplierModalOpen(false);
                  setNewSupplierData({ name: "", contact: "" });
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleCreateSupplierSubmit} noValidate className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Supplier / Company Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Fresh Food Distributors"
                  value={newSupplierData.name}
                  onChange={(e) => {
                    setNewSupplierData({ ...newSupplierData, name: e.target.value });
                    if (supplierErrors.name) setSupplierErrors(prev => ({ ...prev, name: undefined }));
                  }}
                  className={`w-full px-3 py-2 border rounded-lg text-sm bg-transparent outline-none focus:ring-2 focus:ring-indigo-500 ${
                    supplierErrors.name ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                  }`}
                  autoFocus
                />
                <FormFieldError error={supplierErrors.name} />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Contact Number <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="tel"
                    placeholder="e.g. +1 234 567 8901"
                    value={newSupplierData.contact}
                    onChange={(e) => {
                      setNewSupplierData({ ...newSupplierData, contact: e.target.value });
                      if (supplierErrors.contact) setSupplierErrors(prev => ({ ...prev, contact: undefined }));
                    }}
                    className={`w-full pl-9 pr-3 py-2 border rounded-lg text-sm bg-transparent outline-none focus:ring-2 focus:ring-indigo-500 ${
                      supplierErrors.contact ? "border-rose-500 ring-1 ring-rose-500/25" : "border-slate-200 dark:border-slate-800"
                    }`}
                  />
                </div>
                <FormFieldError error={supplierErrors.contact} />
              </div>

              {/* Existing suppliers list with delete */}
              {suppliers.length > 0 && (
                <div className="p-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 rounded-xl">
                  <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Existing Suppliers ({suppliers.length})
                  </span>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {suppliers.map((s) => (
                      <div
                        key={s.supplier_id}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg group"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Truck className="h-3 w-3 text-slate-400 shrink-0" />
                          <div className="min-w-0">
                            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">{s.name}</span>
                            <span className="block text-[10px] text-slate-400 truncate">{s.contact}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteSupplier(s.supplier_id, s.name)}
                          className="p-1 rounded-md text-slate-300 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 opacity-0 group-hover:opacity-100 transition-all shrink-0 cursor-pointer"
                          title={`Remove ${s.name}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsSupplierModalOpen(false);
                    setNewSupplierData({ name: "", contact: "" });
                  }}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={supplierSubmitting}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  {supplierSubmitting ? (
                    <>
                      <RefreshCw className="h-3 w-3 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-3 w-3" />
                      Add Supplier
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Supplier Delete Conflict Resolution Modal */}
      {deleteConflict && (
        <div className="fixed inset-0 bg-slate-900/70 dark:bg-slate-950/85 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 max-w-md w-full rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-rose-100 dark:border-rose-900/30 bg-rose-50/50 dark:bg-rose-950/10">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-rose-100 dark:bg-rose-950/30 rounded-lg border border-rose-200 dark:border-rose-900">
                  <ShieldAlert className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    Supplier Has Linked Items
                  </h3>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Choose how to handle them before removing
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDeleteConflict(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Conflict info */}
              <div className="p-3 bg-amber-50/50 dark:bg-amber-950/10 border border-amber-100 dark:border-amber-900/30 rounded-xl">
                <p className="text-xs text-slate-700 dark:text-slate-300">
                  <span className="font-bold">&quot;{deleteConflict.supplierName}&quot;</span> has{" "}
                  <span className="font-bold text-amber-700 dark:text-amber-400">{deleteConflict.linkedCount} inventory item(s)</span> linked:
                </p>
                <div className="flex flex-wrap gap-1 mt-2">
                  {deleteConflict.linkedItems.map((name, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 px-2 py-0.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full text-[10px] font-medium text-slate-600 dark:text-slate-400"
                    >
                      <Package className="h-2.5 w-2.5" />
                      {name}
                    </span>
                  ))}
                </div>
              </div>

              {/* Option 1: Reassign */}
              {suppliers.filter(s => s.supplier_id !== deleteConflict.supplierId).length > 0 && (
                <div className="p-4 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
                  <div className="flex items-center gap-2">
                    <ArrowRightLeft className="h-4 w-4 text-blue-500" />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Option 1: Reassign Items</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Move all linked items to another supplier, then remove this supplier.
                  </p>
                  <select
                    value={reassignTargetId}
                    onChange={(e) => setReassignTargetId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-xs bg-white dark:bg-slate-950 focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    {suppliers
                      .filter(s => s.supplier_id !== deleteConflict.supplierId)
                      .map(s => (
                        <option key={s.supplier_id} value={s.supplier_id}>
                          {s.name} ({s.contact})
                        </option>
                      ))}
                  </select>
                  <button
                    onClick={handleReassignAndDelete}
                    disabled={deleteResolving || !reassignTargetId}
                    className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {deleteResolving ? (
                      <><RefreshCw className="h-3 w-3 animate-spin" /> Processing...</>
                    ) : (
                      <><ArrowRightLeft className="h-3 w-3" /> Reassign & Remove Supplier</>
                    )}
                  </button>
                </div>
              )}

              {/* Option 2: Force Delete */}
              <div className="p-4 border border-rose-200 dark:border-rose-900/30 bg-rose-50/30 dark:bg-rose-950/5 rounded-xl space-y-3">
                <div className="flex items-center gap-2">
                  <Trash2 className="h-4 w-4 text-rose-500" />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {suppliers.filter(s => s.supplier_id !== deleteConflict.supplierId).length > 0
                      ? "Option 2: Delete Everything"
                      : "Delete Supplier & All Items"}
                  </span>
                </div>
                <p className="text-[11px] text-rose-600 dark:text-rose-400">
                  Permanently delete this supplier <strong>and all {deleteConflict.linkedCount} linked inventory item(s)</strong>. This cannot be undone.
                </p>
                <button
                  onClick={handleForceDelete}
                  disabled={deleteResolving}
                  className="w-full px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {deleteResolving ? (
                    <><RefreshCw className="h-3 w-3 animate-spin" /> Deleting...</>
                  ) : (
                    <><Trash2 className="h-3 w-3" /> Delete Supplier & Items</>
                  )}
                </button>
              </div>

              {/* Cancel */}
              <button
                onClick={() => setDeleteConflict(null)}
                className="w-full px-4 py-2 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 rounded-xl text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
