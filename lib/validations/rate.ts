import { z } from "zod";

export const roomRateSchema = z
  .object({
    room_type: z.string().trim().min(1, "Room type is required"),
    rate_name: z
      .string()
      .trim()
      .min(1, "Rate name is required")
      .min(2, "Rate name must be at least 2 characters")
      .max(100, "Rate name must not exceed 100 characters"),
    price: z
      .coerce
      .number({ message: "Price must be a valid number" })
      .positive("Price must be greater than 0")
      .max(1000000, "Price exceeds maximum allowable rate"),
    start_date: z.string().trim().optional().or(z.literal("")),
    end_date: z.string().trim().optional().or(z.literal("")),
    is_active: z.boolean().default(true),
  })
  .refine(
    (data) => {
      if (data.start_date && data.end_date) {
        return new Date(data.end_date) >= new Date(data.start_date);
      }
      return true;
    },
    {
      message: "End date must be on or after start date",
      path: ["end_date"],
    }
  );

export type RoomRateInput = z.infer<typeof roomRateSchema>;
