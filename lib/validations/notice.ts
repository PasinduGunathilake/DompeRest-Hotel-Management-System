import { z } from "zod";

export const noticeSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .min(3, "Title must be at least 3 characters")
    .max(150, "Title must not exceed 150 characters"),
  body: z
    .string()
    .trim()
    .min(1, "Notice body is required")
    .min(5, "Notice body must be at least 5 characters")
    .max(5000, "Notice body must not exceed 5000 characters"),
});

export type NoticeInput = z.infer<typeof noticeSchema>;

export const staffMessageSchema = z
  .object({
    content: z
      .string()
      .trim()
      .min(1, "Message content cannot be empty")
      .max(2000, "Message cannot exceed 2000 characters"),
    targetType: z.enum(["DEPT", "DIRECT"]),
    department: z.string().trim().optional(),
    recipient_id: z.string().trim().optional(),
    is_urgent: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.targetType === "DIRECT" && (!data.recipient_id || !data.recipient_id.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please choose a recipient staff member",
        path: ["recipient_id"],
      });
    }
    if (data.targetType === "DEPT" && (!data.department || !data.department.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please select a target department",
        path: ["department"],
      });
    }
  });

export type StaffMessageInput = z.infer<typeof staffMessageSchema>;
