import { prisma } from "./prisma";

export async function logAction(params: {
  staffId: string;
  action: string;
  targetType?: string;
  targetId?: string;
  oldValue?: object | null;
  newValue?: object | null;
  ipAddress?: string;
}) {
  try {
    return await prisma.auditLog.create({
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
  } catch (error) {
    console.error("Failed to write audit log:", error);
  }
}
