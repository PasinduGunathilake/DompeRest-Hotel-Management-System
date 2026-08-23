import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

const TRANSIENT_PRISMA_CODES = new Set(["P1001", "P1008", "P1017", "P2024"]);

function isTransientDatabaseError(error: unknown) {
  const candidate = error as { code?: string; message?: string } | null;
  const message = candidate?.message?.toLowerCase() || "";

  return Boolean(
    (candidate?.code && TRANSIENT_PRISMA_CODES.has(candidate.code)) ||
      /connection|connect|timed out|timeout|closed|reset|econnreset|econnrefused|pool/.test(message)
  );
}

/**
 * Retry idempotent database reads when a serverless instance briefly loses its
 * database connection or exhausts a short-lived connection pool.
 */
export async function withDatabaseRetry<T>(
  operation: () => Promise<T>,
  options: { attempts?: number; delayMs?: number } = {}
): Promise<T> {
  const attempts = Math.max(1, options.attempts ?? 3);
  const delayMs = Math.max(0, options.delayMs ?? 75);
  let lastError: unknown;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt === attempts - 1 || !isTransientDatabaseError(error)) {
        throw error;
      }

      await new Promise((resolve) => setTimeout(resolve, delayMs * (attempt + 1)));
    }
  }

  throw lastError ?? new Error("Database operation failed");
}
