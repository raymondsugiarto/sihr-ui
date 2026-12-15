import {
  BuildingIcon,
  CalendarCheckIcon,
  CalendarDaysIcon,
  CalendarRangeIcon,
  ClipboardCheckIcon,
  ClockIcon,
  FileClockIcon,
  FolderTreeIcon,
  BriefcaseIcon,
  LayoutDashboardIcon,
  MapPinIcon,
  PartyPopperIcon,
  RepeatIcon,
  SettingsIcon,
  ShieldCheckIcon,
  UserCogIcon,
  UsersIcon,
  CalendarClockIcon,
  CalendarHeartIcon,
  InboxIcon,
  ListChecksIcon,
  ScaleIcon,
  TreePalmIcon,
  AlarmClockPlusIcon,
  SlidersHorizontalIcon,
  SigmaIcon,
  BellIcon,
  BarChart3Icon,
  UserRoundCheckIcon,
  UsersRoundIcon,
  FileSpreadsheetIcon,
  BanknoteIcon,
  LandmarkIcon,
  ReceiptTextIcon,
  WalletIcon,
  CoinsIcon,
  CreditCardIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { TenantRole } from "@hr/api/merchant";
import type { MessageKey } from "@hr/core/i18n";
import { hasPermission, type Permission } from "./permissions";

export interface NavItem {
  href: string;
  labelKey: MessageKey;
  icon: LucideIcon;
  permission: Permission;
}

export interface NavGroup {
  labelKey: MessageKey;
  items: NavItem[];
}

export const NAV: NavGroup[] = [
  {
    labelKey: "nav.group.overview",
    items: [
      {
        href: "/",
        labelKey: "nav.dashboard",
        icon: LayoutDashboardIcon,
        permission: "dashboard.view",
      },
      {
        href: "/approvals",
        labelKey: "nav.unifiedInbox",
        icon: ListChecksIcon,
        permission: "approval.inbox",
      },
      {
        href: "/notifications",
        labelKey: "nav.notifications",
        icon: BellIcon,
        permission: "notification.read",
      },
    ],
  },
  {
    labelKey: "nav.group.people",
    items: [
      {
        href: "/employees",
        labelKey: "nav.employees",
        icon: UsersIcon,
        permission: "employee.read",
      },
      {
        href: "/departments",
        labelKey: "nav.departments",
        icon: FolderTreeIcon,
        permission: "masterdata.read",
      },
      {
        href: "/positions",
        labelKey: "nav.positions",
        icon: BriefcaseIcon,
        permission: "masterdata.read",
      },
      {
        href: "/work-locations",
        labelKey: "nav.workLocations",
        icon: MapPinIcon,
        permission: "masterdata.read",
      },
    ],
  },
  {
    labelKey: "nav.group.attendance",
    items: [
      {
        href: "/attendance/approvals",
        labelKey: "nav.approvals",
        icon: ClipboardCheckIcon,
        permission: "attendance.review",
      },
      {
        href: "/attendance/corrections",
        labelKey: "nav.corrections",
        icon: FileClockIcon,
        permission: "attendance.review",
      },
      {
        href: "/attendance/daily",
        labelKey: "nav.attendanceDaily",
        icon: CalendarCheckIcon,
        permission: "attendance.read",
      },
      {
        href: "/attendance/monthly",
        labelKey: "nav.attendanceMonthly",
        icon: CalendarRangeIcon,
        permission: "attendance.read",
      },
    ],
  },
  {
    labelKey: "nav.group.roster",
    items: [
      {
        href: "/roster",
        labelKey: "nav.roster",
        icon: CalendarDaysIcon,
        permission: "roster.manage",
      },
      {
        href: "/roster/team",
        labelKey: "nav.teamRoster",
        icon: CalendarClockIcon,
        permission: "roster.team",
      },
      { href: "/shifts", labelKey: "nav.shifts", icon: ClockIcon, permission: "shift.read" },
      {
        href: "/roster/templates",
        labelKey: "nav.templates",
        icon: RepeatIcon,
        permission: "roster.manage",
      },
      {
        href: "/holidays",
        labelKey: "nav.holidays",
        icon: PartyPopperIcon,
        permission: "holiday.read",
      },
    ],
  },
  {
    labelKey: "nav.group.leave",
    items: [
      {
        href: "/leave/inbox",
        labelKey: "nav.leaveInbox",
        icon: InboxIcon,
        permission: "leave.review",
      },
      {
        href: "/leave/requests",
        labelKey: "nav.leaveRequests",
        icon: ListChecksIcon,
        permission: "leave.read",
      },
      {
        href: "/leave/calendar",
        labelKey: "nav.leaveCalendar",
        icon: CalendarHeartIcon,
        permission: "leave.read",
      },
      {
        href: "/leave/balances",
        labelKey: "nav.leaveBalances",
        icon: ScaleIcon,
        permission: "leave.read",
      },
      {
        href: "/leave/types",
        labelKey: "nav.leaveTypes",
        icon: TreePalmIcon,
        permission: "leave.types",
      },
    ],
  },
  {
    labelKey: "nav.group.overtime",
    items: [
      {
        href: "/overtime/inbox",
        labelKey: "nav.overtimeInbox",
        icon: InboxIcon,
        permission: "overtime.review",
      },
      {
        href: "/overtime/requests",
        labelKey: "nav.overtimeRequests",
        icon: AlarmClockPlusIcon,
        permission: "overtime.read",
      },
      {
        href: "/overtime/summary",
        labelKey: "nav.overtimeSummary",
        icon: SigmaIcon,
        permission: "overtime.read",
      },
      {
        href: "/overtime/rules",
        labelKey: "nav.overtimeRules",
        icon: SlidersHorizontalIcon,
        permission: "overtime.read",
      },
    ],
  },
  {
    labelKey: "nav.group.reports",
    items: [
      {
        href: "/reports",
        labelKey: "nav.reports",
        icon: BarChart3Icon,
        permission: "report.read",
      },
      {
        href: "/reports/attendance",
        labelKey: "nav.reportAttendance",
        icon: UserRoundCheckIcon,
        permission: "report.read",
      },
      {
        href: "/reports/leave",
        labelKey: "nav.reportLeave",
        icon: FileSpreadsheetIcon,
        permission: "report.read",
      },
      {
        href: "/reports/headcount",
        labelKey: "nav.reportHeadcount",
        icon: UsersRoundIcon,
        permission: "report.read",
      },
    ],
  },
  {
    labelKey: "nav.group.payroll",
    items: [
      {
        href: "/payroll",
        labelKey: "nav.payrollRuns",
        icon: ReceiptTextIcon,
        permission: "payroll.read",
      },
      {
        href: "/payroll/salaries",
        labelKey: "nav.payrollSalaries",
        icon: WalletIcon,
        permission: "payroll.read",
      },
      {
        href: "/payroll/components",
        labelKey: "nav.payrollComponents",
        icon: CoinsIcon,
        permission: "payroll.read",
      },
      {
        href: "/payroll/settings",
        labelKey: "nav.payrollSettings",
        icon: BanknoteIcon,
        permission: "payroll.read",
      },
      {
        href: "/payroll/statutory",
        labelKey: "nav.payrollStatutory",
        icon: LandmarkIcon,
        permission: "payroll.read",
      },
    ],
  },
  {
    labelKey: "nav.group.company",
    items: [
      { href: "/users", labelKey: "nav.users", icon: UserCogIcon, permission: "user.manage" },
      { href: "/company", labelKey: "nav.company", icon: BuildingIcon, permission: "company.read" },
      {
        href: "/settings",
        labelKey: "nav.settings",
        icon: SettingsIcon,
        permission: "settings.view",
      },
      {
        href: "/billing",
        labelKey: "nav.billing",
        icon: CreditCardIcon,
        permission: "billing.read",
      },
      {
        href: "/audit-logs",
        labelKey: "nav.auditLog",
        icon: ShieldCheckIcon,
        permission: "audit.read",
      },
    ],
  },
];

/** The navigation visible to `role` (empty groups dropped). */
export function navForRole(role: TenantRole): NavGroup[] {
  return NAV.map((g) => ({
    ...g,
    items: g.items.filter((i) => hasPermission(role, i.permission)),
  })).filter((g) => g.items.length > 0);
}
