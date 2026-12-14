/** module/report (web side): dashboard and reports (PRD 3.7). Managers only see their direct reports. */
import { unwrap, type ApiClient, type DownloadResult } from "../core/client";
import type { ExportFormat, ListOutput, PaginationInput, PaginationOutput } from "../core/types";

/** One bucket of a breakdown (department, status, position ...). */
export interface ReportCountOutput {
  id: string;
  name: string;
  count: number;
}

// ---- Dashboard ----

export interface DashboardHeadcountOutput {
  total: number;
  totalActive: number;
  byStatus: ReportCountOutput[];
  byDepartment: ReportCountOutput[];
}

export interface DashboardAttendanceOutput {
  scheduled: number;
  present: number;
  late: number;
  absent: number;
  onLeave: number;
  pendingApproval: number;
}

export interface DashboardLateOutput {
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  minutesLate: number;
  shiftName: string;
  /** instant (RFC 3339) */
  clockInAt: string;
}

export interface DashboardPendingApprovalsOutput {
  attendanceEvents: number;
  attendanceCorrections: number;
  leave: number;
  overtime: number;
  total: number;
}

export interface DashboardLeaveItemOutput {
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  leaveTypeId: string;
  leaveTypeCode: string;
  leaveTypeName: string;
  units: number;
}

export interface DashboardOvertimeTopOutput {
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  requests: number;
  paidMinutes: number;
  paidHours: number;
}

/** GET /reports/dashboard */
export interface DashboardOutput {
  /** tenant-local civil date */
  date: string;
  timezone: string;
  headcount: DashboardHeadcountOutput;
  attendance: DashboardAttendanceOutput;
  /** at most 20 */
  late: DashboardLateOutput[];
  pendingApprovals: DashboardPendingApprovalsOutput;
  leave: { count: number; items: DashboardLeaveItemOutput[] };
  overtime: {
    /** yyyy-MM */
    month: string;
    requests: number;
    employees: number;
    paidMinutes: number;
    paidHours: number;
    top: DashboardOvertimeTopOutput[];
  };
}

// ---- Attendance summary ----

/** Longest range of the attendance summary, in days. */
export const ATTENDANCE_SUMMARY_MAX_DAYS = 62;
/** Longest range of the leave summary, in days. */
export const LEAVE_SUMMARY_MAX_DAYS = 366;

/** GET /reports/attendance-summary and its export (the export ignores paging). */
export interface AttendanceSummaryInput extends PaginationInput {
  from: string;
  to: string;
  departmentId?: string;
  employeeId?: string;
}

/** Counters shared by a row and the totals row. */
export interface AttendanceSummaryCounters {
  scheduledDays: number;
  presentDays: number;
  lateCount: number;
  lateMinutes: number;
  earlyLeaveCount: number;
  earlyLeaveMinutes: number;
  absentDays: number;
  leaveDays: number;
  pendingDays: number;
  missingClockOuts: number;
  workedMinutes: number;
  workedHours: number;
}

export interface AttendanceSummaryRowOutput extends AttendanceSummaryCounters {
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  departmentId: string;
  departmentName: string;
}

export interface AttendanceSummaryOutput extends ListOutput<AttendanceSummaryRowOutput> {
  from: string;
  to: string;
  totals: AttendanceSummaryCounters & { employees: number };
}

// ---- Leave summary ----

/** GET /reports/leave-summary and its export. */
export interface LeaveSummaryInput extends PaginationInput {
  from: string;
  to: string;
  leaveTypeId?: string;
  departmentId?: string;
  employeeId?: string;
}

export interface LeaveSummaryRequestCounts {
  pending: number;
  approved: number;
  rejected: number;
  cancelled: number;
}

export interface LeaveSummaryRowOutput {
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  departmentId: string;
  departmentName: string;
  leaveTypeId: string;
  leaveTypeCode: string;
  leaveTypeName: string;
  requests: LeaveSummaryRequestCounts;
  daysTaken: number;
}

export interface LeaveSummaryOutput {
  from: string;
  to: string;
  items: LeaveSummaryRowOutput[];
  pagination: PaginationOutput;
  totals: { rows: number; requests: LeaveSummaryRequestCounts; daysTaken: number };
}

// ---- Headcount ----

/** GET /reports/headcount and its export. `asOf` defaults to today. */
export interface HeadcountReportInput {
  asOf?: string;
}

export interface HeadcountMovementItemOutput {
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  departmentName: string;
  /** joined / left date */
  date: string;
}

export interface HeadcountMovementOutput {
  from: string;
  to: string;
  count: number;
  items: HeadcountMovementItemOutput[];
}

export interface HeadcountReportOutput {
  asOf: string;
  total: number;
  byDepartment: ReportCountOutput[];
  byPosition: ReportCountOutput[];
  byWorkLocation: ReportCountOutput[];
  byEmploymentType: ReportCountOutput[];
  byStatus: ReportCountOutput[];
  joiners: HeadcountMovementOutput;
  leavers: HeadcountMovementOutput;
}

export function createReportApi(c: ApiClient) {
  const get = async <T>(path: string, query: object, signal?: AbortSignal): Promise<T> =>
    unwrap(await c.get<T>(path, { query: { ...query }, signal }));
  const exportOf = (path: string, input: object, format: ExportFormat): Promise<DownloadResult> =>
    c.download(path, { query: { ...input, format } });
  return {
    /** Everything the dashboard shows for one day (default: today in the tenant time zone). */
    async dashboard(date?: string, signal?: AbortSignal): Promise<DashboardOutput> {
      return get<DashboardOutput>("/reports/dashboard", { date }, signal);
    },

    async attendanceSummary(
      input: AttendanceSummaryInput,
      signal?: AbortSignal,
    ): Promise<AttendanceSummaryOutput> {
      return get<AttendanceSummaryOutput>("/reports/attendance-summary", input, signal);
    },
    async exportAttendanceSummary(
      input: Omit<AttendanceSummaryInput, keyof PaginationInput>,
      format: ExportFormat = "csv",
    ): Promise<DownloadResult> {
      return exportOf("/reports/attendance-summary/export", input, format);
    },

    async leaveSummary(
      input: LeaveSummaryInput,
      signal?: AbortSignal,
    ): Promise<LeaveSummaryOutput> {
      return get<LeaveSummaryOutput>("/reports/leave-summary", input, signal);
    },
    async exportLeaveSummary(
      input: Omit<LeaveSummaryInput, keyof PaginationInput>,
      format: ExportFormat = "csv",
    ): Promise<DownloadResult> {
      return exportOf("/reports/leave-summary/export", input, format);
    },

    async headcount(
      input: HeadcountReportInput = {},
      signal?: AbortSignal,
    ): Promise<HeadcountReportOutput> {
      return get<HeadcountReportOutput>("/reports/headcount", input, signal);
    },
    async exportHeadcount(
      input: HeadcountReportInput = {},
      format: ExportFormat = "csv",
    ): Promise<DownloadResult> {
      return exportOf("/reports/headcount/export", input, format);
    },
  };
}
