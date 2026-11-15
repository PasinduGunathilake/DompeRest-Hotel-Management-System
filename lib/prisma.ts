import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

/**
 * Supabase's transaction pooler (Supavisor/PgBouncer) does not support the
 * named prepared statements Prisma normally uses. Add Prisma's compatibility
 * flag at runtime while preserving the original secret and URL parameters.
 * Prisma CLI continues to use DIRECT_URL through prisma.config.ts.
 */
function getRuntimeDatabaseUrl() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    return undefined;
  }

  try {
    const url = new URL(databaseUrl);
    if (!url.searchParams.has('pgbouncer')) {
      url.searchParams.set('pgbouncer', 'true');
    }
    if (!url.searchParams.has('connect_timeout')) {
      url.searchParams.set('connect_timeout', '15');
    }
    return url.toString();
  } catch {
    // Keep a malformed value intact enough for Prisma to report the original
    // configuration error instead of hiding it behind URL parsing.
    let urlStr = databaseUrl;
    if (!urlStr.includes('pgbouncer=')) {
      urlStr += urlStr.includes('?') ? '&pgbouncer=true' : '?pgbouncer=true';
    }
    if (!urlStr.includes('connect_timeout=')) {
      urlStr += urlStr.includes('?') ? '&connect_timeout=15' : '?connect_timeout=15';
    }
    return urlStr;
  }
}

const runtimeDatabaseUrl = getRuntimeDatabaseUrl();

function createPrismaInstance(): PrismaClient {
  return runtimeDatabaseUrl
    ? new PrismaClient({
        datasources: {
          db: { url: runtimeDatabaseUrl },
        },
      })
    : new PrismaClient();
}

// If global instance exists but lacks newly added models (e.g. staffMessage), recreate it
if (globalForPrisma.prisma && !(globalForPrisma.prisma as any).staffMessage) {
  globalForPrisma.prisma = createPrismaInstance();
}

export const prisma =
  globalForPrisma.prisma || createPrismaInstance();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

const TRANSIENT_PRISMA_CODES = new Set(["P1001", "P1008", "P1017", "P2024"]);

function isTransientDatabaseError(error: unknown) {
  const candidate = error as { code?: string; message?: string } | null;
  const message = candidate?.message?.toLowerCase() || "";

  return Boolean(
    (candidate?.code && TRANSIENT_PRISMA_CODES.has(candidate.code)) ||
      /connection|connect|timed out|timeout|closed|reset|econnreset|econnrefused|pool|reach database/.test(message)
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
