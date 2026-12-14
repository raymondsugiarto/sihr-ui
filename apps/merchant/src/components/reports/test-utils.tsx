import { vi } from "vitest";
import type {
  AttendanceSummaryOutput,
  DashboardOutput,
  HeadcountReportOutput,
  LeaveSummaryOutput,
} from "@hr/api/merchant";

export function envelope(data: unknown, status = 200) {
  return new Response(
    JSON.stringify({
      code: status === 200 ? "SUCCESS" : "INTERNAL_ERROR",
      message: "boom",
      errors: [],
      data,
      timestamp: "",
    }),
    { status, headers: { "Content-Type": "application/json" } },
  );
}

export const emptyPage = {
  items: [],
  pagination: { page: 1, pageSize: 100, totalItems: 0, totalPages: 1 },
};

/** Stand-in for `useFormat` (the real one needs the tenant provider). */
export const fakeFormat = {
  timezone: "Asia/Jakarta",
  zone: "GMT+7",
  dateTime: (v: string | null | undefined) => v ?? "",
  time: (v: string | null | undefined) => `T(${v ?? ""})`,
  date: (v: string | null | undefined) => v ?? "",
  today: () => "2026-12-14",
};

/** Master data and pickers used by the filter bars. */
export function lookupResponse(url: string): Response | null {
  if (url.includes("/departments"))
    return envelope({
      items: [{ id: "d1", code: "OPS", name: "Operations" }],
      pagination: { page: 1, pageSize: 100, totalItems: 1, totalPages: 1 },
    });
  if (url.includes("/leave-types"))
    return envelope({
      items: [{ id: "lt1", code: "AL", name: "Annual leave" }],
      pagination: { page: 1, pageSize: 100, totalItems: 1, totalPages: 1 },
    });
  if (url.includes("/employees") || /\/(positions|work-locations|shifts)\?/.test(url))
    return envelope(emptyPage);
  return null;
}

export const saveDownloadMock = vi.fn();

export const dashboardFixture: DashboardOutput = {
  date: "2026-12-14",
  timezone: "Asia/Jakarta",
  headcount: {
    total: 60,
    totalActive: 52,
    byStatus: [{ id: "active", name: "Active", count: 52 }],
    byDepartment: [
      { id: "d1", name: "Operations", count: 30 },
      { id: "d2", name: "Finance", count: 10 },
    ],
  },
  attendance: { scheduled: 45, present: 40, late: 3, absent: 2, onLeave: 3, pendingApproval: 1 },
  late: [
    {
      employeeId: "e1",
      employeeNumber: "E001",
      employeeName: "Budi Santoso",
      minutesLate: 12,
      shiftName: "Morning",
      clockInAt: "2026-12-14T01:12:00Z",
    },
  ],
  pendingApprovals: {
    attendanceEvents: 1,
    attendanceCorrections: 2,
    leave: 3,
    overtime: 4,
    total: 10,
  },
  leave: {
    count: 1,
    items: [
      {
        employeeId: "e2",
        employeeNumber: "E002",
        employeeName: "Siti Aminah",
        leaveTypeId: "lt1",
        leaveTypeCode: "AL",
        leaveTypeName: "Annual leave",
        units: 1,
      },
    ],
  },
  overtime: {
    month: "2026-12",
    requests: 5,
    employees: 2,
    paidMinutes: 600,
    paidHours: 10,
    top: [
      {
        employeeId: "e3",
        employeeNumber: "E003",
        employeeName: "Andi Wijaya",
        requests: 3,
        paidMinutes: 360,
        paidHours: 6,
      },
    ],
  },
};

export const attendanceFixture: AttendanceSummaryOutput = {
  from: "2026-12-01",
  to: "2026-12-31",
  items: [
    {
      employeeId: "e1",
      employeeNumber: "E001",
      employeeName: "Budi Santoso",
      departmentId: "d1",
      departmentName: "Operations",
      scheduledDays: 10,
      presentDays: 8,
      lateCount: 2,
      lateMinutes: 25,
      earlyLeaveCount: 0,
      earlyLeaveMinutes: 0,
      absentDays: 1,
      leaveDays: 1,
      pendingDays: 0,
      missingClockOuts: 0,
      workedMinutes: 3750,
      workedHours: 62.5,
    },
  ],
  pagination: { page: 1, pageSize: 50, totalItems: 120, totalPages: 3 },
  totals: {
    employees: 120,
    scheduledDays: 1200,
    presentDays: 1000,
    lateCount: 33,
    lateMinutes: 400,
    earlyLeaveCount: 4,
    earlyLeaveMinutes: 40,
    absentDays: 50,
    leaveDays: 150,
    pendingDays: 0,
    missingClockOuts: 7,
    workedMinutes: 60000,
    workedHours: 1000,
  },
};

export const leaveFixture: LeaveSummaryOutput = {
  from: "2026-12-01",
  to: "2026-12-31",
  items: [
    {
      employeeId: "e1",
      employeeNumber: "E001",
      employeeName: "Budi Santoso",
      departmentId: "d1",
      departmentName: "Operations",
      leaveTypeId: "lt1",
      leaveTypeCode: "AL",
      leaveTypeName: "Annual leave",
      requests: { pending: 1, approved: 2, rejected: 0, cancelled: 0 },
      daysTaken: 3.5,
    },
  ],
  pagination: { page: 1, pageSize: 50, totalItems: 1, totalPages: 1 },
  totals: {
    rows: 1,
    requests: { pending: 1, approved: 2, rejected: 0, cancelled: 0 },
    daysTaken: 3.5,
  },
};

export const headcountFixture: HeadcountReportOutput = {
  asOf: "2026-12-14",
  total: 52,
  byDepartment: [{ id: "d1", name: "Operations", count: 30 }],
  byPosition: [{ id: "p1", name: "Operator", count: 20 }],
  byWorkLocation: [{ id: "w1", name: "Head office", count: 52 }],
  byEmploymentType: [{ id: "permanent", name: "Permanent", count: 40 }],
  byStatus: [{ id: "active", name: "Active", count: 52 }],
  joiners: {
    from: "2026-11-15",
    to: "2026-12-14",
    count: 1,
    items: [
      {
        employeeId: "e9",
        employeeNumber: "E009",
        employeeName: "Rina Putri",
        departmentName: "Operations",
        date: "2026-12-01",
      },
    ],
  },
  leavers: { from: "2026-11-15", to: "2026-12-14", count: 0, items: [] },
};
