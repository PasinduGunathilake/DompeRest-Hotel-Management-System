import { z } from "zod";
import { PHONE_REGEX } from "./common";

export const guestDirectorySchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, "First name is required")
    .min(2, "First name must be at least 2 characters")
    .max(50, "First name must not exceed 50 characters"),
  lastName: z
    .string()
    .trim()
    .min(1, "Last name is required")
    .max(50, "Last name must not exceed 50 characters"),
  phone: z
    .string()
    .trim()
    .min(1, "Phone number is required")
    .regex(PHONE_REGEX, "Please provide a valid phone number (e.g. +1 555 123 4567 or 0712345678)"),
  email: z
    .string()
    .trim()
    .email("Please provide a valid email address")
    .optional()
    .or(z.literal("")),
  nationality: z.string().trim().optional(),
  idType: z.string().trim().min(1, "ID type is required"),
  idNumber: z
    .string()
    .trim()
    .max(50, "ID number must not exceed 50 characters")
    .optional()
    .or(z.literal("")),
  streetAddress: z.string().trim().max(150, "Street address too long").optional().or(z.literal("")),
  city: z.string().trim().max(50, "City too long").optional().or(z.literal("")),
  state: z.string().trim().max(50, "State too long").optional().or(z.literal("")),
  postalCode: z.string().trim().max(20, "Postal code too long").optional().or(z.literal("")),
  country: z.string().trim().max(50, "Country too long").optional().or(z.literal("")),
});

export type GuestDirectoryInput = z.infer<typeof guestDirectorySchema>;

export const receptionistGuestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Full name is required")
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name must not exceed 100 characters"),
  phone: z
    .string()
    .trim()
    .min(1, "Phone number is required")
    .regex(PHONE_REGEX, "Please provide a valid phone number (e.g. 0712345678 or +1234567890)"),
  email: z
    .string()
    .trim()
    .email("Please provide a valid email address")
    .optional()
    .or(z.literal("")),
  address: z
    .string()
    .trim()
    .max(250, "Address must not exceed 250 characters")
    .optional()
    .or(z.literal("")),
  idType: z.string().trim().min(1, "ID type is required"),
  idNumber: z
    .string()
    .trim()
    .max(50, "ID number must not exceed 50 characters")
    .optional()
    .or(z.literal("")),
  docUrl: z.string().optional().or(z.literal("")),
  verified: z.boolean().default(false),
});

export type ReceptionistGuestInput = z.infer<typeof receptionistGuestSchema>;

export const quickGuestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Guest name is required")
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must not exceed 100 characters"),
  phone: z
    .string()
    .trim()
    .min(1, "Phone number is required")
    .regex(PHONE_REGEX, "Please enter a valid phone number"),
});

export type QuickGuestInput = z.infer<typeof quickGuestSchema>;
