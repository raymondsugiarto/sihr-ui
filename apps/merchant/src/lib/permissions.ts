import type { TenantRole } from "@hr/api/merchant";

/** Roles that may use the Merchant Portal (PRD 3.8). Employees use the mobile app. */
export const PORTAL_ROLES: readonly TenantRole[] = ["tenant_admin", "hr", "manager"];

export function isPortalRole(role: TenantRole): boolean {
  return PORTAL_ROLES.includes(role);
}

const ADMIN: TenantRole[] = ["tenant_admin"];
const HR: TenantRole[] = ["tenant_admin", "hr"];
const STAFF: TenantRole[] = ["tenant_admin", "hr", "manager"];

/**
 * Fixed RBAC (FR-1.5), mirroring the backend route guards (`authn.RequireRoles` in each
 * module's router.go). The backend stays the authority; this only hides what would 403.
 */
export const PERMISSIONS = {
  "dashboard.view": STAFF,
  "employee.read": STAFF,
  "employee.write": HR,
  "employee.documents": HR,
  /** Granting tenant_admin / hr through an employee invite. */
  "employee.invitePrivileged": ADMIN,
  "masterdata.read": STAFF,
  "masterdata.write": HR,
  "attendance.read": STAFF,
  "attendance.review": STAFF,
  "roster.manage": HR,
  "roster.team": STAFF,
  "shift.read": STAFF,
  "shift.write": HR,
  "holiday.read": STAFF,
  "holiday.write": HR,
  /** Leave types (FR-5.1): read is open to every role, the portal page is for admin/HR. */
  "leave.types": HR,
  /** Balance report (managers: their team) and the leave request list. */
  "leave.read": STAFF,
  /** Approval inbox and approve / reject (managers: direct reports). */
  "leave.review": STAFF,
  /** Allocate / adjust balances, grant the yearly quota, cancel approved leave. */
  "leave.manage": HR,
  /** Overtime rules page (read-only for managers) and the summary report. */
  "overtime.read": STAFF,
  /** Overtime approval inbox and approve / reject (managers: direct reports). */
  "overtime.review": STAFF,
  /** Unified approval inbox across leave, overtime and attendance (PRD 3.7); read-only, decisions stay in each module. */
  "approval.inbox": STAFF,
  /** In-app notification center (PRD 3.7); every portal role sees its own notifications. */
  "notification.read": STAFF,
  /** Reports and the dashboard data behind them (PRD 3.7); managers only see their direct reports. */
  "report.read": STAFF,
  /** Payroll (salary data): setup, pay runs, payslips and exports. admin and HR only. */
  "payroll.read": HR,
  /** Create / edit components, salaries, pay items and settings; create, calculate and void runs. */
  "payroll.manage": HR,
  /** Approve and lock a run, and void an approved one: tenant_admin only (backend: RequireRoles admin). */
  "payroll.approve": ADMIN,
  /** Edit the overtime rules (the backend also lets HR cancel approved overtime). */
  "overtime.manage": HR,
  "user.manage": ADMIN,
  "device.reset": HR,
  "company.read": STAFF,
  "company.write": ADMIN,
  "settings.view": HR,
  "settings.write": ADMIN,
  "audit.read": HR,
  /** The company's plan, usage and invoices from the platform: tenant_admin only (backend: /billing RequireRoles admin). */
  "billing.read": ADMIN,
  "account.self": STAFF,
} as const satisfies Record<string, readonly TenantRole[]>;

export type Permission = keyof typeof PERMISSIONS;

export function hasPermission(
  role: TenantRole | null | undefined,
  permission: Permission,
): boolean {
  if (!role) return false;
  return (PERMISSIONS[permission] as readonly TenantRole[]).includes(role);
}
