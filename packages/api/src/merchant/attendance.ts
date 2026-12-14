/** module/attendance (web side): approval inbox, corrections, day summaries, CSV export. */
import { seg, unwrap, type ApiClient, type DownloadResult } from "../core/client";
import type { ExportFormat, ListOutput, PaginationInput } from "../core/types";

export type EventStatus = "approved" | "pending" | "rejected";
export type EventType = "clock_in" | "clock_out";
export type CorrectionStatus = "pending" | "approved" | "rejected" | "cancelled";
export type DayStatus =
  | "present"
  | "absent"
  | "pending_approval"
  | "scheduled"
  | "day_off"
  | "holiday"
  | "on_leave"
  | "no_schedule";

export const DAY_STATUSES: readonly DayStatus[] = [
  "present",
  "absent",
  "pending_approval",
  "scheduled",
  "day_off",
  "holiday",
  "on_leave",
  "no_schedule",
];

export interface ReviewInput {
  note?: string;
}

/** A note is mandatory on reject (2..1000 chars). */
export interface RejectInput {
  note: string;
}

export interface ListEventsInput extends PaginationInput {
  status?: EventStatus;
  employeeId?: string;
  departmentId?: string;
  startDate?: string;
  endDate?: string;
}

/** Use one of: `date`, `startDate`+`endDate`, or `view: "monthly"` + `month` (YYYY-MM). */
export interface ListDaysInput {
  date?: string;
  startDate?: string;
  endDate?: string;
  month?: string;
  employeeId?: string;
  departmentId?: string;
  status?: DayStatus;
  view?: "monthly";
}

export interface ListCorrectionsInput extends PaginationInput {
  status?: CorrectionStatus;
  employeeId?: string;
}

/** The geofence the event was checked against (map view). */
export interface LocationOutput {
  id: string;
  code: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
}

export interface EventOutput {
  id: string;
  employeeId: string;
  employeeName?: string;
  eventType: EventType;
  source: string;
  workDate: string | null;
  occurredAt: string;
  serverReceivedAt: string;
  clientReportedAt: string | null;
  isOffline: boolean;
  latitude: number | null;
  longitude: number | null;
  accuracyMeters: number | null;
  distanceMeters: number | null;
  inRange: boolean;
  workLocation: LocationOutput | null;
  isMockLocation: boolean;
  flags: string[];
  reason: string;
  hasPhoto: boolean;
  status: EventStatus;
  autoApproved: boolean;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewNote: string;
  correctionId: string | null;
  createdAt: string;
}

export interface DayOutput {
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  date: string;
  status: DayStatus;
  shiftId?: string;
  shiftName?: string;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  clockIn: EventOutput | null;
  clockOut: EventOutput | null;
  isLate: boolean;
  lateMinutes: number;
  isEarlyLeave: boolean;
  earlyLeaveMinutes: number;
  isAbsent: boolean;
  missingClockOut: boolean;
  workedMinutes: number;
  pendingCount: number;
  rejectedCount: number;
  offDayWork: boolean;
  holidayName?: string;
}

export interface MonthlyOutput {
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  month: string;
  scheduledDays: number;
  presentDays: number;
  lateDays: number;
  lateMinutes: number;
  earlyLeaveDays: number;
  earlyLeaveMinutes: number;
  absentDays: number;
  pendingDays: number;
  leaveDays: number;
  missingClockOuts: number;
  workedMinutes: number;
}

export interface CorrectionOutput {
  id: string;
  employeeId: string;
  employeeName?: string;
  workDate: string;
  eventType: EventType;
  requestedAt: string;
  reason: string;
  status: CorrectionStatus;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewNote: string;
  attendanceEventId: string | null;
  createdAt: string;
}

export function createAttendanceApi(c: ApiClient) {
  const ev = (id: string) => `/attendance-events/${seg(id)}`;
  const co = (id: string) => `/attendance-corrections/${seg(id)}`;
  return {
    async listEvents(
      input: ListEventsInput = {},
      signal?: AbortSignal,
    ): Promise<ListOutput<EventOutput>> {
      return unwrap(
        await c.get<ListOutput<EventOutput>>("/attendance-events", { query: { ...input }, signal }),
      );
    },
    async getEvent(id: string, signal?: AbortSignal): Promise<EventOutput> {
      return unwrap(await c.get<EventOutput>(ev(id), { signal }));
    },
    /** The proof photo of one's own clock event (JPEG/PNG/WebP, once, within 24 h). */
    async attachEventPhoto(id: string, file: File): Promise<EventOutput> {
      const form = new FormData();
      form.append("file", file);
      return unwrap(await c.post<EventOutput>(`${ev(id)}/photo`, form));
    },
    /** Same visibility as the event; 404 when there is no photo. */
    async eventPhoto(id: string, signal?: AbortSignal): Promise<DownloadResult> {
      return c.download(`${ev(id)}/photo`, { signal });
    },
    async approveEvent(id: string, input: ReviewInput = {}): Promise<EventOutput> {
      return unwrap(await c.post<EventOutput>(`${ev(id)}/approve`, input));
    },
    async rejectEvent(id: string, input: RejectInput): Promise<EventOutput> {
      return unwrap(await c.post<EventOutput>(`${ev(id)}/reject`, input));
    },
    /** Day summaries (whole range in one page). */
    async listDays(
      input: Omit<ListDaysInput, "view" | "month">,
      signal?: AbortSignal,
    ): Promise<ListOutput<DayOutput>> {
      return unwrap(
        await c.get<ListOutput<DayOutput>>("/attendance-days", { query: { ...input }, signal }),
      );
    },
    async listMonthly(
      input: { month: string; employeeId?: string; departmentId?: string },
      signal?: AbortSignal,
    ): Promise<ListOutput<MonthlyOutput>> {
      return unwrap(
        await c.get<ListOutput<MonthlyOutput>>("/attendance-days", {
          query: { ...input, view: "monthly" },
          signal,
        }),
      );
    },
    async exportDays(input: ListDaysInput, format: ExportFormat = "csv"): Promise<DownloadResult> {
      return c.download("/attendance-days/export", { query: { ...input, format } });
    },
    async listCorrections(
      input: ListCorrectionsInput = {},
      signal?: AbortSignal,
    ): Promise<ListOutput<CorrectionOutput>> {
      return unwrap(
        await c.get<ListOutput<CorrectionOutput>>("/attendance-corrections", {
          query: { ...input },
          signal,
        }),
      );
    },
    async approveCorrection(id: string, input: ReviewInput = {}): Promise<CorrectionOutput> {
      return unwrap(await c.post<CorrectionOutput>(`${co(id)}/approve`, input));
    },
    async rejectCorrection(id: string, input: RejectInput): Promise<CorrectionOutput> {
      return unwrap(await c.post<CorrectionOutput>(`${co(id)}/reject`, input));
    },
  };
}
