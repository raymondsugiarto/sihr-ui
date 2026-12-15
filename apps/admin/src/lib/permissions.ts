import type { PlatformRole } from "@hr/api/platform";
import { PLATFORM_ROLES } from "@hr/api/platform";

const SUPER: PlatformRole[] = ["super_admin"];
const BILLING: PlatformRole[] = ["super_admin", "finance"];
const ALL: PlatformRole[] = ["super_admin", "support", "finance"];

/** Mirrors the platform route guards in module/tenant and module/platform router.go. */
export const PERMISSIONS = {
  "tenant.read": ALL,
  "tenant.create": SUPER,
  "tenant.status": SUPER,
  "tenant.plan": BILLING,
  "plan.read": ALL,
  "plan.write": BILLING,
  "plan.delete": SUPER,
  "platformUser.manage": SUPER,
  "audit.read": SUPER,
  /** Billing and invoices: the backend refuses support everywhere (module/billing router.go). */
  "billing.read": BILLING,
  "billing.write": BILLING,
  /** Reversing a recorded payment is super_admin only. */
  "billing.reversePayment": SUPER,
} as const satisfies Record<string, readonly PlatformRole[]>;

export type Permission = keyof typeof PERMISSIONS;

export function isPlatformRole(role: unknown): role is PlatformRole {
  return typeof role === "string" && (PLATFORM_ROLES as readonly string[]).includes(role);
}

export function hasPermission(role: PlatformRole | null | undefined, p: Permission): boolean {
  return !!role && (PERMISSIONS[p] as readonly PlatformRole[]).includes(role);
}
