import { z } from "zod";

export const complianceExportSchema = z
  .object({
    format: z.enum(["json", "jsonl", "csv"]),
    startDate: z.string().trim().optional().or(z.literal("")),
    endDate: z.string().trim().optional().or(z.literal("")),
    reason: z
      .string()
      .trim()
      .min(1, "Export reason is required for compliance audit trails")
      .min(5, "Reason must be at least 5 characters")
      .max(500, "Reason must not exceed 500 characters"),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return new Date(data.endDate) >= new Date(data.startDate);
      }
      return true;
    },
    {
      message: "End date must be on or after start date",
      path: ["endDate"],
    }
  );

export type ComplianceExportInput = z.infer<typeof complianceExportSchema>;

export const legalHoldSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Hold name/reference is required")
    .min(3, "Hold name must be at least 3 characters")
    .max(150, "Hold name must not exceed 150 characters"),
  reason: z
    .string()
    .trim()
    .min(1, "Reason is required for legal hold creation")
    .min(5, "Reason must be at least 5 characters")
    .max(1000, "Reason must not exceed 1000 characters"),
});

export type LegalHoldInput = z.infer<typeof legalHoldSchema>;

export const releaseHoldSchema = z.object({
  releaseReason: z
    .string()
    .trim()
    .min(1, "Release justification is required")
    .min(5, "Justification must be at least 5 characters")
    .max(1000, "Justification must not exceed 1000 characters"),
});

export type ReleaseHoldInput = z.infer<typeof releaseHoldSchema>;
