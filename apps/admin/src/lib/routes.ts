import type { PlatformRole } from "@hr/api/platform";
import { hasPermission, isPlatformRole, type Permission } from "./permissions";

export const ROUTE_RULES: ReadonlyArray<{ prefix: string; permission: Permission }> = [
  { prefix: "/tenants", permission: "tenant.read" },
  { prefix: "/plans", permission: "plan.read" },
  { prefix: "/users", permission: "platformUser.manage" },
  { prefix: "/audit-logs", permission: "audit.read" },
  { prefix: "/billing", permission: "billing.read" },
];

function matches(prefix: string, pathname: string): boolean {
  const path = pathname.split("?")[0] ?? "/";
  return path === prefix || path.startsWith(`${prefix}/`);
}

export function canAccessPath(role: PlatformRole | null | undefined, pathname: string): boolean {
  if (!isPlatformRole(role)) return false;
  const rule = ROUTE_RULES.find((r) => matches(r.prefix, pathname));
  return !rule || hasPermission(role, rule.permission);
}

export function safeNextPath(next: string | null | undefined): string {
  if (
    !next ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.startsWith("/\\") ||
    next.startsWith("/login")
  ) {
    return "/tenants";
  }
  return next;
}
