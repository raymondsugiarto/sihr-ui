/** module/overtime (web side): rules, requests + inbox, monthly summary (PRD 3.6). */
import { seg, unwrap, type ApiClient, type DownloadResult } from "../core/client";
import type { ExportFormat, ListOutput, PaginationInput } from "../core/types";

export type OvertimeStatus = "pending" | "approved" | "rejected" | "cancelled";
export const OVERTIME_STATUSES: readonly OvertimeStatus[] = [
  "pending",
  "approved",
  "rejected",
  "cancelled",
];

/** `request` = pre-approval, `claim` = post-claim based on attendance. */
export type OvertimeSource = "request" | "claim";
export const OVERTIME_SOURCES: readonly OvertimeSource[] = ["request", "claim"];

export type OvertimeRoundingMode = "down" | "nearest";
export const OVERTIME_ROUNDING_MODES: readonly OvertimeRoundingMode[] = ["down", "nearest"];

/** 0 = no rounding. */
export const OVERTIME_ROUNDING_STEPS = [0, 15, 30, 60] as const;

/** PUT /overtime-rules (full body). */
export interface UpdateOvertimeRulesInput {
  /** 0..480 */
  minDurationMinutes: number;
  /** 1..24 */
  maxHoursPerDay: number;
  /** 1..744 */
  maxHoursPerMonth: number;
  /** 0, 15, 30 or 60 */
  roundingMinutes: number;
  roundingMode: OvertimeRoundingMode;
}

export interface OvertimeRulesOutput extends UpdateOvertimeRulesInput {
  /** true while HR has not saved rules and the built-in defaults apply */
  isDefault: boolean;
  updatedAt: string;
}

/** POST /overtime-requests: give exactly one of `endTime` and `durationMinutes`. */
export interface CreateOvertimeRequestInput {
  source?: OvertimeSource;
  /** tenant-local yyyy-MM-dd */
  workDate: string;
  /** HH:MM */
  startTime: string;
  /** HH:MM; at or before startTime = next day */
  endTime?: string;
  /** 1..1440 */
  durationMinutes?: number;
  /** 3..1000 */
  reason: string;
}

export interface ApproveOvertimeInput {
  note?: string;
}

/** The note is mandatory on reject (2..1000 chars). */
export interface RejectOvertimeInput {
  note: string;
}

/** The note is mandatory when HR cancels an approved request. */
export interface CancelOvertimeInput {
  note?: string;
}

/** GET /overtime-requests, /overtime-requests/inbox, /me/overtime-requests. Dates select work dates. */
export interface ListOvertimeRequestsInput extends PaginationInput {
  status?: OvertimeStatus;
  source?: OvertimeSource;
  employeeId?: string;
  departmentId?: string;
  startDate?: string;
  endDate?: string;
}

export interface OvertimeRequestOutput {
  id: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  departmentId: string;
  source: OvertimeSource;
  /** tenant-local civil date */
  workDate: string;
  /** tenant-local HH:MM */
  startTime: string;
  endTime: string;
  crossesMidnight: boolean;
  startAt: string;
  endAt: string;
  /** requested duration */
  minutes: number;
  /** what the rounding rule pays */
  paidMinutes: number;
  /** claims only: minutes verified against attendance */
  verifiedMinutes: number | null;
  reason: string;
  status: OvertimeStatus;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewNote: string;
  cancelledBy: string | null;
  cancelledAt: string | null;
  cancelNote: string;
  /** approve / reject is open to the caller right now */
  canDecide: boolean;
  /** cancel is open to the caller right now */
  canCancel: boolean;
  createdAt: string;
  updatedAt: string;
}

/** GET /overtime-summary and its CSV export. `month` is yyyy-MM. */
export interface OvertimeSummaryInput extends PaginationInput {
  month: string;
  employeeId?: string;
  departmentId?: string;
}

export interface OvertimeSummaryOutput {
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  departmentId: string;
  departmentName: string;
  month: string;
  requestCount: number;
  /** unrounded sum */
  computedMinutes: number;
  /** sum of the rounded minutes of approved requests (the payroll input) */
  paidMinutes: number;
  paidHours: number;
}

export function createOvertimeApi(c: ApiClient) {
  const req = (id: string) => `/overtime-requests/${seg(id)}`;
  const list = async (
    path: string,
    input: ListOvertimeRequestsInput,
    signal?: AbortSignal,
  ): Promise<ListOutput<OvertimeRequestOutput>> =>
    unwrap(await c.get<ListOutput<OvertimeRequestOutput>>(path, { query: { ...input }, signal }));
  return {
    // ---- Rules (FR-6.3) ----
    async getRules(signal?: AbortSignal): Promise<OvertimeRulesOutput> {
      return unwrap(await c.get<OvertimeRulesOutput>("/overtime-rules", { signal }));
    },
    /** Full update (PUT); admin / HR only. */
    async updateRules(input: UpdateOvertimeRulesInput): Promise<OvertimeRulesOutput> {
      return unwrap(await c.put<OvertimeRulesOutput>("/overtime-rules", input));
    },

    // ---- Requests (FR-6.1, FR-6.2) ----
    async createRequest(input: CreateOvertimeRequestInput): Promise<OvertimeRequestOutput> {
      return unwrap(await c.post<OvertimeRequestOutput>("/overtime-requests", input));
    },
    async myRequests(input: ListOvertimeRequestsInput = {}, signal?: AbortSignal) {
      return list("/me/overtime-requests", input, signal);
    },
    /** Team (manager) or all (admin, hr). */
    async listRequests(input: ListOvertimeRequestsInput = {}, signal?: AbortSignal) {
      return list("/overtime-requests", input, signal);
    },
    /** Pending requests the caller can decide. */
    async inbox(input: ListOvertimeRequestsInput = {}, signal?: AbortSignal) {
      return list("/overtime-requests/inbox", input, signal);
    },
    async getRequest(id: string, signal?: AbortSignal): Promise<OvertimeRequestOutput> {
      return unwrap(await c.get<OvertimeRequestOutput>(req(id), { signal }));
    },
    /** The rules are re-checked on approval: a 422 explains which one failed. */
    async approveRequest(
      id: string,
      input: ApproveOvertimeInput = {},
    ): Promise<OvertimeRequestOutput> {
      return unwrap(await c.post<OvertimeRequestOutput>(`${req(id)}/approve`, input));
    },
    async rejectRequest(id: string, input: RejectOvertimeInput): Promise<OvertimeRequestOutput> {
      return unwrap(await c.post<OvertimeRequestOutput>(`${req(id)}/reject`, input));
    },
    async cancelRequest(
      id: string,
      input: CancelOvertimeInput = {},
    ): Promise<OvertimeRequestOutput> {
      return unwrap(await c.post<OvertimeRequestOutput>(`${req(id)}/cancel`, input));
    },

    // ---- Summary (FR-6.4) ----
    async summary(
      input: OvertimeSummaryInput,
      signal?: AbortSignal,
    ): Promise<ListOutput<OvertimeSummaryOutput>> {
      return unwrap(
        await c.get<ListOutput<OvertimeSummaryOutput>>("/overtime-summary", {
          query: { ...input },
          signal,
        }),
      );
    },
    async exportSummary(
      input: Omit<OvertimeSummaryInput, keyof PaginationInput>,
      format: ExportFormat = "csv",
    ): Promise<DownloadResult> {
      return c.download("/overtime-summary/export", { query: { ...input, format } });
    },
    async mySummary(month?: string, signal?: AbortSignal): Promise<OvertimeSummaryOutput> {
      return unwrap(
        await c.get<OvertimeSummaryOutput>("/me/overtime-summary", { query: { month }, signal }),
      );
    },
  };
}
