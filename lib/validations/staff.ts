import { z } from "zod";
import { PHONE_REGEX } from "./common";

export const createStaffSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "Username is required")
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username must not exceed 30 characters")
    .regex(/^[a-zA-Z0-9_.-]+$/, "Username may only contain letters, numbers, underscores, and hyphens"),
  password: z
    .string()
    .min(1, "Password is required")
    .min(6, "Password must be at least 6 characters")
    .max(100, "Password must not exceed 100 characters"),
  role: z.string().trim().min(1, "Staff role is required"),
  first_name: z
    .string()
    .trim()
    .min(1, "First name is required")
    .min(2, "First name must be at least 2 characters")
    .max(50, "First name must not exceed 50 characters"),
  last_name: z
    .string()
    .trim()
    .min(1, "Last name is required")
    .max(50, "Last name must not exceed 50 characters"),
  department: z
    .string()
    .trim()
    .min(1, "Department is required")
    .max(50, "Department must not exceed 50 characters"),
  contact_number: z
    .string()
    .trim()
    .min(1, "Contact number is required")
    .regex(PHONE_REGEX, "Please provide a valid contact phone number"),
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("Please provide a valid email address"),
  salary: z
    .coerce
    .number({ message: "Salary must be a valid number" })
    .min(0, "Salary cannot be negative")
    .max(10000000, "Salary exceeds maximum limit"),
});

export type CreateStaffInput = z.infer<typeof createStaffSchema>;
