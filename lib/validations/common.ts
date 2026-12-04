import { z } from "zod";

/**
 * Common regex patterns
 */
export const PHONE_REGEX = /^(?:(?:\+|00)\d{1,3}[\s-]?)?(?:\(?\d{2,4}\)?[\s-]?)?\d{3,4}[\s-]?\d{3,4}$/;
export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_REGEX = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

/**
 * Format Zod errors into a key-value map of fieldName -> errorMessage
 */
export function formatZodErrors(error: z.ZodError): Record<string, string> {
  const formatted: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (key !== undefined && key !== null) {
      const field = String(key);
      if (!formatted[field]) {
        formatted[field] = issue.message;
      }
    }
  }
  return formatted;
}

/**
 * Safely validate data against a Zod schema with user-friendly error output
 */
export function validateData<T>(
  schema: z.ZodType<T>,
  data: unknown
): { success: true; data: T } | { success: false; errors: Record<string, string>; message: string } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }

  const errors = formatZodErrors(result.error);
  const firstMessage = result.error.issues[0]?.message || "Validation failed";
  return {
    success: false,
    errors,
    message: firstMessage,
  };
}
