import { z } from "zod";

export const createInventoryItemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Item name is required")
    .min(2, "Item name must be at least 2 characters")
    .max(100, "Item name must not exceed 100 characters"),
  stock_qty: z
    .coerce
    .number({ message: "Initial stock must be a number" })
    .int("Initial stock must be an integer")
    .min(0, "Stock quantity cannot be negative")
    .max(1000000, "Stock quantity too large"),
  reorder_level: z
    .coerce
    .number({ message: "Reorder level must be a number" })
    .int("Reorder level must be an integer")
    .min(0, "Reorder level cannot be negative")
    .max(1000000, "Reorder level too large"),
  supplier_id: z.string().trim().min(1, "Please select a supplier"),
});

export type CreateInventoryItemInput = z.infer<typeof createInventoryItemSchema>;

export const stockAdjustSchema = z.object({
  quantity: z
    .coerce
    .number({ message: "Quantity must be a valid number" })
    .int("Quantity must be a whole number")
    .positive("Quantity must be greater than 0")
    .max(100000, "Quantity exceeds adjustment maximum"),
});

export type StockAdjustInput = z.infer<typeof stockAdjustSchema>;

export const createSupplierSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Supplier name is required")
    .min(2, "Supplier name must be at least 2 characters")
    .max(100, "Supplier name must not exceed 100 characters"),
  contact: z
    .string()
    .trim()
    .min(1, "Contact detail is required")
    .min(3, "Contact must be at least 3 characters")
    .max(60, "Contact must not exceed 60 characters"),
});

export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
