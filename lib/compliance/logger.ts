import { prisma } from "@/lib/prisma";
import {
  ComplianceLogEventInput,
  ComplianceSeverityType,
  ComplianceOutcomeType,
} from "./types";
import { redactSensitiveData, sanitizeLogString } from "./sanitizer";

export const DEFAULT_RETENTION_DAYS = 90;

/**
 * Persists an authoritative compliance event into the compliance log.
 * Enforces UTC timestamps, 90-day default retention expiration, data sanitization,
 * and automatic association with active legal/audit holds.
 */
export async function logComplianceEvent(input: ComplianceLogEventInput) {
  try {
    const nowUtc = input.eventTimeUtc ? new Date(input.eventTimeUtc) : new Date();
    const retentionDays = input.retentionDays && input.retentionDays >= DEFAULT_RETENTION_DAYS
      ? input.retentionDays
      : DEFAULT_RETENTION_DAYS;

    const expiresAt = new Date(nowUtc.getTime() + retentionDays * 24 * 60 * 60 * 1000);

    const sanitizedBefore = input.beforeValue ? redactSensitiveData(input.beforeValue) : undefined;
    const sanitizedAfter = input.afterValue ? redactSensitiveData(input.afterValue) : undefined;
    const sanitizedMetadata = input.metadata ? redactSensitiveData(input.metadata) : undefined;

    const logRecord = await prisma.complianceLog.create({
      data: {
        event_time_utc: nowUtc,
        ingested_time_utc: new Date(),
        event_type: sanitizeLogString(input.eventType),
        severity: (input.severity || "INFO") as any,
        actor_user_id: input.actorUserId || null,
        actor_role: input.actorRole || null,
        target_type: input.targetType || null,
        target_id: input.targetId || null,
        action: sanitizeLogString(input.action),
        outcome: input.outcome || "success",
        source_ip: input.sourceIp || null,
        user_agent: input.userAgent ? sanitizeLogString(input.userAgent).slice(0, 500) : null,
        request_id: input.requestId || null,
        session_id_hash: input.sessionIdHash || null,
        before_value: sanitizedBefore ? JSON.parse(JSON.stringify(sanitizedBefore)) : undefined,
        after_value: sanitizedAfter ? JSON.parse(JSON.stringify(sanitizedAfter)) : undefined,
        reason: input.reason ? sanitizeLogString(input.reason) : null,
        metadata: sanitizedMetadata ? JSON.parse(JSON.stringify(sanitizedMetadata)) : undefined,
        schema_version: 1,
        expires_at: expiresAt,
      },
    });

    // Check for active holds that apply to this event
    const activeHolds = await prisma.complianceHold.findMany({
      where: { status: "ACTIVE" },
    });

    for (const hold of activeHolds) {
      let isMatching = false;
      const scope = (hold.scope_filter as any) || {};

      if (scope.eventTypes && Array.isArray(scope.eventTypes) && scope.eventTypes.includes(input.eventType)) {
        isMatching = true;
      }
      if (scope.actorUserIds && Array.isArray(scope.actorUserIds) && input.actorUserId && scope.actorUserIds.includes(input.actorUserId)) {
        isMatching = true;
      }
      if (scope.targetIds && Array.isArray(scope.targetIds) && input.targetId && scope.targetIds.includes(input.targetId)) {
        isMatching = true;
      }

      if (isMatching) {
        await prisma.complianceHoldLog.create({
          data: {
            log_id: logRecord.id,
            hold_id: hold.hold_id,
          },
        }).catch((err) => console.error("Error linking hold to compliance log:", err));
      }
    }

    return logRecord;
  } catch (error) {
    console.error("FATAL: Failed to write authoritative compliance log to database:", error);
    // Operational resilience: attempt console output in structured JSON format
    const emergencyPayload = {
      compliance_buffer_emergency: true,
      timestamp: new Date().toISOString(),
      eventType: input.eventType,
      action: input.action,
      error: String(error),
    };
    console.error(JSON.stringify(emergencyPayload));
    return null;
  }
}

/**
 * Separate internal audit trail tracking all Owner accesses, searches, and exports on compliance logs
 */
export async function logComplianceAccess(params: {
  actorUserId?: string | null;
  actorRole?: string | null;
  action: string;
  queryParams?: any;
  resourceId?: string | null;
  reason?: string | null;
  sourceIp?: string | null;
  userAgent?: string | null;
  status?: "SUCCESS" | "DENIED" | "ERROR";
  details?: any;
}) {
  try {
    return await prisma.complianceAccessAudit.create({
      data: {
        timestamp_utc: new Date(),
        actor_user_id: params.actorUserId || null,
        actor_role: params.actorRole || null,
        action: sanitizeLogString(params.action),
        query_params: params.queryParams ? JSON.parse(JSON.stringify(params.queryParams)) : undefined,
        resource_id: params.resourceId || null,
        reason: params.reason ? sanitizeLogString(params.reason) : null,
        source_ip: params.sourceIp || null,
        user_agent: params.userAgent ? sanitizeLogString(params.userAgent).slice(0, 500) : null,
        status: params.status || "SUCCESS",
        details: params.details ? JSON.parse(JSON.stringify(params.details)) : undefined,
      },
    });
  } catch (error) {
    console.error("Failed to write compliance access audit:", error);
  }
}
