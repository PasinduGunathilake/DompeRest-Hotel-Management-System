import { z } from "zod";

export const roomSchema = z.object({
  room_number: z
    .string()
    .trim()
    .min(1, "Room number is required")
    .max(20, "Room number must not exceed 20 characters"),
  room_type: z.string().trim().min(1, "Room type is required"),
  floor: z
    .coerce
    .number({ message: "Floor must be a number" })
    .int("Floor must be an integer")
    .min(0, "Floor cannot be negative")
    .max(200, "Floor must be 200 or less"),
  amenities: z.array(z.string().trim()).default([]),
});

export type RoomInput = z.infer<typeof roomSchema>;
