import type { UserRole } from "@/types/auth";

/**
 * Who counts as TrackFlow staff on the public site. The same rule as the backoffice
 * (`uis/backoffice/lib/access.ts`): a self-registered account is a customer (`user` role);
 * admins and managers are staff.
 */
export const STAFF_ROLES: readonly UserRole[] = ["admin", "manager"];

/** Where staff land after signing in when no page was requested. Customers land on `/`. */
export const STAFF_HOME_PATH = "/candidates";

export function isStaff(role: UserRole | null | undefined): boolean {
  return role != null && STAFF_ROLES.includes(role);
}
