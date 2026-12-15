import type { TenantRole } from "@hr/api/merchant";
import { hasPermission, isPortalRole, type Permission } from "./permissions";

/**
 * Route guard table. Patterns use `:param` segments; the first matching rule wins, so more
 * specific patterns come first. Paths without a rule are open to every portal role.
 */
export const ROUTE_RULES: ReadonlyArray<{ pattern: string; permission: Permission }> = [
  { pattern: "/employees/new", permission: "employee.write" },
  { pattern: "/employees/import", permission: "employee.write" },
  { pattern: "/employees/:id/edit", permission: "employee.write" },
  { pattern: "/employees", permission: "employee.read" },
  { pattern: "/departments", permission: "masterdata.read" },
  { pattern: "/positions", permission: "masterdata.read" },
  { pattern: "/work-locations", permission: "masterdata.read" },
  { pattern: "/attendance/approvals", permission: "attendance.review" },
  { pattern: "/attendance/corrections", permission: "attendance.review" },
  { pattern: "/attendance/events", permission: "attendance.review" },
  { pattern: "/attendance", permission: "attendance.read" },
  { pattern: "/roster/team", permission: "roster.team" },
  { pattern: "/roster/templates", permission: "roster.manage" },
  { pattern: "/roster", permission: "roster.manage" },
  { pattern: "/leave/types", permission: "leave.types" },
  { pattern: "/leave/inbox", permission: "leave.review" },
  { pattern: "/leave", permission: "leave.read" },
  { pattern: "/overtime/inbox", permission: "overtime.review" },
  { pattern: "/overtime", permission: "overtime.read" },
  { pattern: "/approvals", permission: "approval.inbox" },
  { pattern: "/notifications", permission: "notification.read" },
  { pattern: "/reports", permission: "report.read" },
  { pattern: "/payroll", permission: "payroll.read" },
  { pattern: "/shifts", permission: "shift.read" },
  { pattern: "/holidays", permission: "holiday.read" },
  { pattern: "/users", permission: "user.manage" },
  { pattern: "/company", permission: "company.read" },
  { pattern: "/settings", permission: "settings.view" },
  { pattern: "/audit-logs", permission: "audit.read" },
  { pattern: "/billing", permission: "billing.read" },
  { pattern: "/account", permission: "account.self" },
];

/** Prefix match on whole segments; `:x` matches any one segment. */
export function matchesPattern(pattern: string, pathname: string): boolean {
  const p = pattern.split("/").filter(Boolean);
  const s = pathname.split("?")[0]!.split("/").filter(Boolean);
  if (s.length < p.length) return false;
  return p.every((seg, i) => seg.startsWith(":") || seg === s[i]);
}

export function requiredPermission(pathname: string): Permission | null {
  return ROUTE_RULES.find((r) => matchesPattern(r.pattern, pathname))?.permission ?? null;
}

/** Whether `role` may open `pathname` in the Merchant Portal. */
export function canAccessPath(role: TenantRole | null | undefined, pathname: string): boolean {
  if (!role || !isPortalRole(role)) return false;
  const perm = requiredPermission(pathname);
  return perm === null || hasPermission(role, perm);
}

/** Public (unauthenticated) pages of the Merchant Portal. */
export const PUBLIC_PATHS = ["/login", "/signup", "/invite", "/forgot-password", "/reset-password"];

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => matchesPattern(p, pathname));
}

/**
 * Sanitises a post-login redirect target: only same-origin absolute paths, never protocol-
 * relative ("//evil") or public auth pages.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  if (isPublicPath(next)) return "/";
  return next;
}
