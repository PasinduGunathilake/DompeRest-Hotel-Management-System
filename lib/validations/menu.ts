import { z } from "zod";

export const menuItemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Menu item name is required")
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must not exceed 100 characters"),
  category: z.string().trim().min(1, "Category is required"),
  price: z
    .coerce
    .number({ message: "Price must be a valid number" })
    .positive("Price must be greater than 0")
    .max(100000, "Price exceeds allowable maximum"),
  available: z.boolean().default(true),
});

export type MenuItemInput = z.infer<typeof menuItemSchema>;
