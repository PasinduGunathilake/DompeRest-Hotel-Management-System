import { z } from "zod";
import { DATE_REGEX } from "./common";

export const newBookingSchema = z
  .object({
    guest_id: z.string().trim().min(1, "Please select or register a guest"),
    room_id: z.string().trim().min(1, "Please select an available room"),
    check_in: z
      .string()
      .trim()
      .min(1, "Check-in date is required")
      .regex(DATE_REGEX, "Check-in date must be in YYYY-MM-DD format"),
    check_out: z
      .string()
      .trim()
      .min(1, "Check-out date is required")
      .regex(DATE_REGEX, "Check-out date must be in YYYY-MM-DD format"),
    advance_deposit: z
      .coerce
      .number({ message: "Advance deposit must be a valid number" })
      .min(0, "Deposit cannot be negative")
      .default(0),
    payment_method: z.string().trim().min(1, "Payment method is required"),
    reference_number: z.string().trim().max(100, "Reference number too long").optional().or(z.literal("")),
  })
  .refine(
    (data) => {
      if (data.check_in && data.check_out) {
        return new Date(data.check_out) > new Date(data.check_in);
      }
      return true;
    },
    {
      message: "Check-out date must be strictly after check-in date",
      path: ["check_out"],
    }
  );

export type NewBookingInput = z.infer<typeof newBookingSchema>;

export const roomTransferSchema = z
  .object({
    current_room_id: z.string().trim().min(1, "Current room ID is required"),
    new_room_id: z.string().trim().min(1, "Please select a replacement room"),
    reason: z.string().trim().max(255, "Reason cannot exceed 255 characters").optional().or(z.literal("")),
  })
  .refine((data) => data.new_room_id !== data.current_room_id, {
    message: "New room must be different from the currently assigned room",
    path: ["new_room_id"],
  });

export type RoomTransferInput = z.infer<typeof roomTransferSchema>;

export const foodOrderItemSchema = z.object({
  item_id: z.string().trim().min(1, "Item ID is required"),
  quantity: z.coerce.number().int().positive("Quantity must be at least 1"),
  price: z.coerce.number().min(0, "Price cannot be negative"),
});

export const foodOrderFormSchema = z.object({
  booking_id: z.string().trim().min(1, "Booking reference is missing"),
  items: z.array(foodOrderItemSchema).min(1, "Please add at least one item to your basket"),
  dietary_notes: z.string().trim().max(500, "Dietary notes must not exceed 500 characters").optional().or(z.literal("")),
});

export type FoodOrderFormInput = z.infer<typeof foodOrderFormSchema>;

export const billingCheckoutSchema = z
  .object({
    room_charges: z.coerce.number().min(0, "Room charges cannot be negative"),
    food_charges: z.coerce.number().min(0, "Food charges cannot be negative"),
    other_charges: z
      .coerce
      .number({ message: "Other charges must be a valid number" })
      .min(0, "Other charges cannot be negative"),
    discount: z
      .coerce
      .number({ message: "Discount must be a valid number" })
      .min(0, "Discount cannot be negative"),
    payment_method: z.string().trim().min(1, "Payment method is required"),
    reference_number: z.string().trim().max(100, "Reference number too long").optional().or(z.literal("")),
  })
  .refine(
    (data) => {
      const subtotal = data.room_charges + data.food_charges + data.other_charges;
      return data.discount <= subtotal;
    },
    {
      message: "Discount cannot exceed the total charges amount",
      path: ["discount"],
    }
  );

export type BillingCheckoutInput = z.infer<typeof billingCheckoutSchema>;
