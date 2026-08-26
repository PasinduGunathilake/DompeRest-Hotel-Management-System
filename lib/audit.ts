import { prisma } from "./prisma";
import { logComplianceEvent } from "./compliance/logger";

export async function logAction(params: {
  staffId: string;
  action: string;
  targetType?: string;
  targetId?: string;
  oldValue?: object | null;
  newValue?: object | null;
  ipAddress?: string;
  actorRole?: string;
  severity?: "INFO" | "WARN" | "ERROR" | "CRITICAL";
  outcome?: "success" | "failure" | "denied";
  reason?: string;
}) {
  try {
    const auditRecord = await prisma.auditLog.create({
      data: {
        staff_id: params.staffId,
        action: params.action,
        target_type: params.targetType,
        target_id: params.targetId,
        old_value: params.oldValue ? JSON.parse(JSON.stringify(params.oldValue)) : undefined,
        new_value: params.newValue ? JSON.parse(JSON.stringify(params.newValue)) : undefined,
        ip_address: params.ipAddress,
      },
    });

    // Also forward to authoritative 90-day compliance retention engine
    await logComplianceEvent({
      eventType: params.targetType ? `${params.targetType.toUpperCase()}_EVENT` : "OPERATIONAL_ACTION",
      severity: params.severity || "INFO",
      actorUserId: params.staffId,
      actorRole: params.actorRole,
      targetType: params.targetType,
      targetId: params.targetId,
      action: params.action,
      outcome: params.outcome || "success",
      sourceIp: params.ipAddress,
      beforeValue: params.oldValue,
      afterValue: params.newValue,
      reason: params.reason,
    });

    return auditRecord;
  } catch (error) {
    console.error("Failed to write audit log:", error);
  }
}

