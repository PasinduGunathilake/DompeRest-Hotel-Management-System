import { z } from "zod";
import { DATE_REGEX, TIME_REGEX } from "./common";

export const recordAttendanceSchema = z
  .object({
    staff_id: z.string().trim().min(1, "Please select or verify a staff member"),
    date: z
      .string()
      .trim()
      .min(1, "Date is required")
      .regex(DATE_REGEX, "Date must be in YYYY-MM-DD format"),
    status: z.enum(["present", "absent", "half_day", "leave"], {
      message: "Invalid attendance status",
    }),
    clock_in: z.string().trim().optional().or(z.literal("")),
    clock_out: z.string().trim().optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.status !== "absent") {
      if (!data.clock_in) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Clock-in time is required for active attendance status",
          path: ["clock_in"],
        });
      } else if (!TIME_REGEX.test(data.clock_in)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Clock-in time must be in HH:MM format",
          path: ["clock_in"],
        });
      }

      if (data.clock_out && !TIME_REGEX.test(data.clock_out)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Clock-out time must be in HH:MM format",
          path: ["clock_out"],
        });
      }

      if (data.clock_in && data.clock_out && TIME_REGEX.test(data.clock_in) && TIME_REGEX.test(data.clock_out)) {
        if (data.clock_out <= data.clock_in) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Clock-out time must be later than clock-in time",
            path: ["clock_out"],
          });
        }
      }
    }
  });

export type RecordAttendanceInput = z.infer<typeof recordAttendanceSchema>;

export const clockOutEditSchema = z.object({
  clock_out: z
    .string()
    .trim()
    .min(1, "Clock-out time is required")
    .regex(TIME_REGEX, "Time must be in HH:MM format (24-hour)"),
});

export type ClockOutEditInput = z.infer<typeof clockOutEditSchema>;
