import crypto from "crypto";

const SENSITIVE_KEYS_REGEX = /password|token|secret|api_?key|auth|bearer|credit_?card|cvv|pin|ssn|nic_doc|passport_doc/i;

/**
 * Deeply redacts sensitive keys from objects or primitives before persistence
 */
export function redactSensitiveData(data: any, depth = 0): any {
  if (depth > 8 || data === null || data === undefined) {
    return data;
  }

  if (data instanceof Date) {
    return data;
  }

  if (typeof data === "string") {
    // Check for potential bearer tokens or basic auth strings
    if (/bearer\s+[a-zA-Z0-9_\-\.]+/i.test(data)) {
      return data.replace(/bearer\s+([a-zA-Z0-9_\-\.]+)/gi, "Bearer [REDACTED]");
    }
    return data;
  }

  if (typeof data === "number" || typeof data === "boolean") {
    return data;
  }

  if (Array.isArray(data)) {
    return data.map((item) => redactSensitiveData(item, depth + 1));
  }

  if (typeof data === "object") {
    const sanitized: Record<string, any> = {};
    for (const [key, value] of Object.entries(data)) {
      if (SENSITIVE_KEYS_REGEX.test(key)) {
        sanitized[key] = "[REDACTED]";
      } else if (value instanceof Date) {
        sanitized[key] = value;
      } else if (typeof value === "object" && value !== null) {
        sanitized[key] = redactSensitiveData(value, depth + 1);
      } else {
        sanitized[key] = value;
      }
    }
    return sanitized;
  }

  return data;
}

/**
 * Neutralizes CSV formula injection by prepending a single quote if the field begins with unsafe formula prefixes
 */
export function sanitizeCsvField(field: any): string {
  if (field === null || field === undefined) {
    return "";
  }

  let str = typeof field === "object" ? JSON.stringify(field) : String(field);

  // Strip or escape internal double quotes
  str = str.replace(/"/g, '""');

  // Prevent formula injection
  const formulaTriggers = ["=", "+", "-", "@", "\t", "\r", "%"];
  if (formulaTriggers.some((char) => str.startsWith(char))) {
    str = `'${str}`;
  }

  return `"${str}"`;
}

/**
 * Computes a SHA-256 hexadecimal hash for any string or buffer
 */
export function computeSha256(content: string | Buffer): string {
  return crypto.createHash("sha256").update(content).digest("hex");
}

/**
 * Safely hashes session identifiers to preserve auditability without exposing active session credentials
 */
export function hashSessionId(sessionId?: string | null): string | null {
  if (!sessionId) return null;
  return crypto.createHash("sha256").update(sessionId).digest("hex").slice(0, 32);
}

/**
 * Strips dangerous control characters and newlines from strings to prevent log forging
 */
export function sanitizeLogString(input: string): string {
  if (!input) return "";
  return input.replace(/[\r\n\x00-\x1F\x7F]/g, " ").trim();
}
