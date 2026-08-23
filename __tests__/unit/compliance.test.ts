import { describe, it, expect } from "vitest";
import {
  redactSensitiveData,
  sanitizeCsvField,
  computeSha256,
  hashSessionId,
  sanitizeLogString,
} from "@/lib/compliance/sanitizer";

describe("Compliance Sanitizer & Cryptographic Security", () => {
  it("should deeply redact sensitive passwords, API keys, tokens, and bearer auth strings", () => {
    const rawPayload = {
      username: "kasun",
      password: "SuperSecretPassword123!",
      api_key: "sk_live_99882233",
      token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9",
      credit_card: "4111-2222-3333-4444",
      cvv: "123",
      nested: {
        pin: "9988",
        auth_header: "Bearer secret-bearer-token-value",
        public_data: "safe_value",
      },
    };

    const redacted = redactSensitiveData(rawPayload);

    expect(redacted.password).toBe("[REDACTED]");
    expect(redacted.api_key).toBe("[REDACTED]");
    expect(redacted.token).toBe("[REDACTED]");
    expect(redacted.credit_card).toBe("[REDACTED]");
    expect(redacted.cvv).toBe("[REDACTED]");
    expect(redacted.nested.pin).toBe("[REDACTED]");
    expect(redacted.nested.auth_header).toBe("[REDACTED]");
    expect(redacted.nested.public_data).toBe("safe_value");
    expect(redacted.username).toBe("kasun");
  });

  it("should neutralize CSV formula injection attacks", () => {
    const maliciousFormula1 = "=1+1";
    const maliciousFormula2 = "+cmd|' /C calc'!A0";
    const maliciousFormula3 = "-2+5+cmd";
    const maliciousFormula4 = "@SUM(1,2)";
    const safeText = "Room 101 Standard Single";

    expect(sanitizeCsvField(maliciousFormula1)).toBe("\"'=1+1\"");
    expect(sanitizeCsvField(maliciousFormula2)).toBe("\"'+cmd|' /C calc'!A0\"");
    expect(sanitizeCsvField(maliciousFormula3)).toBe("\"'-2+5+cmd\"");
    expect(sanitizeCsvField(maliciousFormula4)).toBe("\"'@SUM(1,2)\"");
    expect(sanitizeCsvField(safeText)).toBe("\"Room 101 Standard Single\"");
  });

  it("should compute deterministic SHA-256 digests and safe session hashes", () => {
    const sampleText = "Grand Plaza Hotel Compliance Event 2026-08-23";
    const hash1 = computeSha256(sampleText);
    const hash2 = computeSha256(sampleText);

    expect(hash1).toBe(hash2);
    expect(hash1.length).toBe(64); // 256 bits in hex

    const sessionHash = hashSessionId("session_cookie_abc123");
    expect(sessionHash).toBeDefined();
    expect(sessionHash?.length).toBe(32);
  });

  it("should strip control characters and newlines to prevent log injection", () => {
    const dirtyString = "User action\r\nFORGED_LOG_ENTRY [ADMIN_LOGIN]\x00";
    const sanitized = sanitizeLogString(dirtyString);

    expect(sanitized).not.toContain("\r");
    expect(sanitized).not.toContain("\n");
    expect(sanitized).toContain("User action  FORGED_LOG_ENTRY [ADMIN_LOGIN]");
  });
});
