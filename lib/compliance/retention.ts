import { prisma } from "@/lib/prisma";
import { RetentionEvaluationResult } from "./types";
import { DEFAULT_RETENTION_DAYS } from "./logger";

export interface RetentionRunOptions {
  dryRun?: boolean;
  retentionDays?: number;
  actorUserId?: string;
  actorRole?: string;
}

/**
 * Evaluates records against the 90-day retention policy and legal hold overrides.
 * Guarantees that:
 * 1. Records younger than retention period (default 90 days) are preserved.
 * 2. Records with active holds are preserved indefinitely regardless of age.
 * 3. Dry-run mode produces a full audit preview without modifying the database.
 * 4. Actual purges are performed transactionally and logged.
 */
export async function evaluateComplianceRetention(
  options: RetentionRunOptions = {}
): Promise<RetentionEvaluationResult> {
  const dryRun = options.dryRun ?? true;
  const retentionDays = options.retentionDays && options.retentionDays >= DEFAULT_RETENTION_DAYS
    ? options.retentionDays
    : DEFAULT_RETENTION_DAYS;

  const nowUtc = new Date();
  const cutoffUtc = new Date(nowUtc.getTime() - retentionDays * 24 * 60 * 60 * 1000);

  const errors: string[] = [];

  // Total compliance records in system
  const totalCount = await prisma.complianceLog.count();

  // Records still within active retention window
  const activeWindowCount = await prisma.complianceLog.count({
    where: {
      event_time_utc: { gte: cutoffUtc },
    },
  });

  // Expired candidates (older than retention window)
  const expiredLogs = await prisma.complianceLog.findMany({
    where: {
      event_time_utc: { lt: cutoffUtc },
    },
    include: {
      holds: {
        include: {
          hold: true,
        },
      },
    },
  });

  const activeHolds = await prisma.complianceHold.findMany({
    where: { status: "ACTIVE" },
  });

  const holdProtectedLogIds = new Set<string>();
  const eligibleForDeletionLogIds: string[] = [];

  for (const log of expiredLogs) {
    // 1. Direct active hold links
    const hasDirectActiveHold = log.holds.some((h) => h.hold.status === "ACTIVE");
    if (hasDirectActiveHold) {
      holdProtectedLogIds.add(log.id);
      continue;
    }

    // 2. Evaluated active hold scope match
    let isMatchedByHold = false;
    for (const hold of activeHolds) {
      const scope = (hold.scope_filter as any) || {};
      if (scope.eventTypes && Array.isArray(scope.eventTypes) && scope.eventTypes.includes(log.event_type)) {
        isMatchedByHold = true;
        break;
      }
      if (scope.actorUserIds && Array.isArray(scope.actorUserIds) && log.actor_user_id && scope.actorUserIds.includes(log.actor_user_id)) {
        isMatchedByHold = true;
        break;
      }
      if (scope.targetIds && Array.isArray(scope.targetIds) && log.target_id && scope.targetIds.includes(log.target_id)) {
        isMatchedByHold = true;
        break;
      }
    }

    if (isMatchedByHold) {
      holdProtectedLogIds.add(log.id);
    } else {
      eligibleForDeletionLogIds.push(log.id);
    }
  }

  let deletedCount = 0;

  if (!dryRun && eligibleForDeletionLogIds.length > 0) {
    try {
      const deleteResult = await prisma.complianceLog.deleteMany({
        where: {
          id: { in: eligibleForDeletionLogIds },
        },
      });
      deletedCount = deleteResult.count;
    } catch (e: any) {
      errors.push(`Error executing retention purge: ${e.message || String(e)}`);
    }
  }

  const result: RetentionEvaluationResult = {
    evaluatedAtUtc: nowUtc.toISOString(),
    retentionDaysConfigured: retentionDays,
    dryRun,
    totalEvaluated: totalCount,
    retainedUnderRetentionPeriod: activeWindowCount,
    retainedUnderHold: holdProtectedLogIds.size,
    eligibleForDeletion: eligibleForDeletionLogIds.length,
    deletedCount,
    errors,
  };

  // Record retention job run in compliance access audit
  try {
    await prisma.complianceAccessAudit.create({
      data: {
        actor_user_id: options.actorUserId || "SYSTEM_CRON",
        actor_role: options.actorRole || "SYSTEM",
        action: dryRun ? "RETENTION_DRY_RUN" : "RETENTION_PURGE_EXECUTE",
        status: errors.length === 0 ? "SUCCESS" : "ERROR",
        details: result as any,
        reason: `90-day retention evaluation ${dryRun ? "(Simulation)" : "(Executed)"}`,
      },
    });
  } catch (e) {
    console.error("Failed to log retention execution audit:", e);
  }

  return result;
}
