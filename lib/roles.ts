export const STAFF_ROLES = ["SystemAdmin", "Owner", "Manager", "Receptionist", "Cooker", "Cleaner"] as const;

export function hasRole(role: string | null | undefined, allowedRoles: readonly string[]) {
  return Boolean(role && (allowedRoles.includes(role) || (role === "SystemAdmin" && allowedRoles.includes("Owner"))));
}

export function canManageStaff(actorRole: string, targetRole: string) {
  if (!STAFF_ROLES.includes(targetRole as typeof STAFF_ROLES[number])) return false;
  if (actorRole === "SystemAdmin") return true;
  if (actorRole === "Owner") return targetRole !== "SystemAdmin";
  return actorRole === "Manager" && ["Receptionist", "Cooker", "Cleaner"].includes(targetRole);
}

export function tracksAttendance(role: string) {
  return role !== "Owner" && role !== "SystemAdmin";
}

export function roleLabel(role: string) {
  return role === "SystemAdmin" ? "System Administrator" : role;
}
