/** module/leave (web side): leave types, balances + report, approval inbox, requests, calendar. */
import { seg, unwrap, type ApiClient, type DownloadResult } from "../core/client";
import type { ExportFormat, ListOutput, PaginationInput } from "../core/types";

export type LeaveRequestStatus = "pending" | "approved" | "rejected" | "cancelled";

export const LEAVE_REQUEST_STATUSES: readonly LeaveRequestStatus[] = [
  "pending",
  "approved",
  "rejected",
  "cancelled",
];

/** POST /leave-types and the full body of PUT /leave-types/:id. Quota in days, steps of 0.5. */
export interface CreateLeaveTypeInput {
  /** 2..30 letters/digits */
  code: string;
  name: string;
  description?: string;
  isPaid: boolean;
  /** 0..366 */
  defaultAnnualQuota: number;
  requiresAttachment: boolean;
  allowHalfDay: boolean;
  isActive?: boolean;
}
export type UpdateLeaveTypeInput = CreateLeaveTypeInput;

export interface ListLeaveTypesInput extends PaginationInput {
  search?: string;
  activeOnly?: boolean;
}

export interface LeaveTypeOutput {
  id: string;
  code: string;
  name: string;
  description: string;
  isPaid: boolean;
  defaultAnnualQuota: number;
  tracksBalance: boolean;
  requiresAttachment: boolean;
  allowHalfDay: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AllocateMode = "set" | "adjust";

/** POST /leave-balances/allocate. `set`: days = new entitlement; `adjust`: days = delta (may be < 0). */
export interface AllocateLeaveBalanceInput {
  employeeId: string;
  leaveTypeId: string;
  year: number;
  mode: AllocateMode;
  days: number;
  /** required, 2..500 */
  note: string;
}

/** POST /leave-balances/allocate-year: grants default quotas where no balance exists yet. */
export interface AllocateLeaveYearInput {
  year: number;
  leaveTypeId?: string;
  departmentId?: string;
  /** Employees who joined during the year get the whole months from their join month. */
  proRate?: boolean;
  /** Add the unused days of the previous year, at most `carryOverMax` per employee and type. */
  carryOver?: boolean;
  /** Required (above 0) when `carryOver` is set. */
  carryOverMax?: number;
}

export interface AllocateLeaveYearOutput {
  year: number;
  created: number;
  skipped: number;
  carriedDays: number;
  proRatedRows: number;
}

export interface ListLeaveBalancesInput extends PaginationInput {
  year?: number;
  employeeId?: string;
  departmentId?: string;
  leaveTypeId?: string;
}

export interface LeaveBalanceOutput {
  id: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  departmentId: string;
  departmentName: string;
  leaveTypeId: string;
  leaveTypeCode: string;
  leaveTypeName: string;
  year: number;
  entitlement: number;
  used: number;
  pending: number;
  remaining: number;
  note: string;
  updatedAt: string;
}

/** POST /leave-requests (JSON, or multipart when `file` is set). Dates are tenant-local yyyy-MM-dd. */
export interface CreateLeaveRequestInput {
  /** HR / tenant admin only: file for this employee instead of oneself. */
  employeeId?: string;
  /** With `employeeId`: approve in the same step (never for one's own request). */
  approve?: boolean;
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  startHalfDay?: boolean;
  endHalfDay?: boolean;
  /** 3..1000 */
  reason: string;
  /** PDF, JPEG or PNG */
  file?: File;
}

export interface ReviewLeaveInput {
  note?: string;
}

/** The note is mandatory on reject (2..1000 chars). */
export interface RejectLeaveInput {
  note: string;
}

/** The note is mandatory when HR cancels an approved request. */
export interface CancelLeaveInput {
  note?: string;
}

/** GET /leave-requests, /leave-requests/inbox, /me/leave-requests. Dates select overlapping requests. */
export interface ListLeaveRequestsInput extends PaginationInput {
  status?: LeaveRequestStatus;
  employeeId?: string;
  departmentId?: string;
  leaveTypeId?: string;
  startDate?: string;
  endDate?: string;
}

/** One counted day of a request. */
export interface LeaveDayOutput {
  date: string;
  units: number;
}

export interface LeaveRequestOutput {
  id: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  leaveTypeId: string;
  leaveTypeCode: string;
  leaveTypeName: string;
  isPaid: boolean;
  startDate: string;
  endDate: string;
  startHalfDay: boolean;
  endHalfDay: boolean;
  /** counted working days */
  days: number;
  reason: string;
  hasAttachment: boolean;
  attachmentName: string;
  status: LeaveRequestStatus;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewNote: string;
  cancelledBy: string | null;
  cancelledAt: string | null;
  cancelNote: string;
  /** single reads only */
  breakdown?: LeaveDayOutput[];
  createdAt: string;
  updatedAt: string;
}

/** The calendar range is at most 93 days. */
export const MAX_LEAVE_CALENDAR_DAYS = 93;

export interface LeaveCalendarInput {
  startDate: string;
  endDate: string;
  employeeId?: string;
  departmentId?: string;
  leaveTypeId?: string;
  status?: "pending" | "approved";
}

export interface LeaveCalendarEntryOutput {
  requestId: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  departmentId: string;
  leaveTypeId: string;
  leaveTypeCode: string;
  leaveTypeName: string;
  status: "pending" | "approved";
  units: number;
}

export interface LeaveCalendarDayOutput {
  date: string;
  entries: LeaveCalendarEntryOutput[];
}

/** Only dates with leave are listed. */
export interface LeaveCalendarOutput {
  startDate: string;
  endDate: string;
  days: LeaveCalendarDayOutput[];
}

/** Builds the JSON body, or multipart/form-data when an attachment is sent. */
export function leaveRequestBody(
  input: CreateLeaveRequestInput,
): FormData | Record<string, unknown> {
  const { file, ...fields } = input;
  if (!file) return { ...fields };
  const form = new FormData();
  if (fields.employeeId) form.append("employeeId", fields.employeeId);
  if (fields.approve) form.append("approve", "true");
  form.append("leaveTypeId", fields.leaveTypeId);
  form.append("startDate", fields.startDate);
  form.append("endDate", fields.endDate);
  form.append("startHalfDay", String(fields.startHalfDay ?? false));
  form.append("endHalfDay", String(fields.endHalfDay ?? false));
  form.append("reason", fields.reason);
  form.append("file", file);
  return form;
}

export function createLeaveApi(c: ApiClient) {
  const type = (id: string) => `/leave-types/${seg(id)}`;
  const req = (id: string) => `/leave-requests/${seg(id)}`;
  return {
    // ---- Leave types (FR-5.1) ----
    async listTypes(
      input: ListLeaveTypesInput = {},
      signal?: AbortSignal,
    ): Promise<ListOutput<LeaveTypeOutput>> {
      return unwrap(
        await c.get<ListOutput<LeaveTypeOutput>>("/leave-types", { query: { ...input }, signal }),
      );
    },
    async getType(id: string, signal?: AbortSignal): Promise<LeaveTypeOutput> {
      return unwrap(await c.get<LeaveTypeOutput>(type(id), { signal }));
    },
    async createType(input: CreateLeaveTypeInput): Promise<LeaveTypeOutput> {
      return unwrap(await c.post<LeaveTypeOutput>("/leave-types", input));
    },
    /** Full update (PUT). */
    async updateType(id: string, input: UpdateLeaveTypeInput): Promise<LeaveTypeOutput> {
      return unwrap(await c.put<LeaveTypeOutput>(type(id), input));
    },
    /** Soft delete; 409 once balances or requests exist. */
    async removeType(id: string): Promise<void> {
      await c.delete(type(id));
    },

    // ---- Balances (FR-5.2, FR-5.7) ----
    async myBalances(year?: number, signal?: AbortSignal): Promise<LeaveBalanceOutput[]> {
      return unwrap(
        await c.get<LeaveBalanceOutput[]>("/me/leave-balances", { query: { year }, signal }),
      );
    },
    async listBalances(
      input: ListLeaveBalancesInput = {},
      signal?: AbortSignal,
    ): Promise<ListOutput<LeaveBalanceOutput>> {
      return unwrap(
        await c.get<ListOutput<LeaveBalanceOutput>>("/leave-balances", {
          query: { ...input },
          signal,
        }),
      );
    },
    async exportBalances(
      input: Omit<ListLeaveBalancesInput, keyof PaginationInput> = {},
      format: ExportFormat = "csv",
    ): Promise<DownloadResult> {
      return c.download("/leave-balances/export", { query: { ...input, format } });
    },
    async allocateBalance(input: AllocateLeaveBalanceInput): Promise<LeaveBalanceOutput> {
      return unwrap(await c.post<LeaveBalanceOutput>("/leave-balances/allocate", input));
    },
    async allocateYear(input: AllocateLeaveYearInput): Promise<AllocateLeaveYearOutput> {
      return unwrap(await c.post<AllocateLeaveYearOutput>("/leave-balances/allocate-year", input));
    },

    // ---- Requests (FR-5.3 .. FR-5.5) ----
    async createRequest(input: CreateLeaveRequestInput): Promise<LeaveRequestOutput> {
      return unwrap(await c.post<LeaveRequestOutput>("/leave-requests", leaveRequestBody(input)));
    },
    async myRequests(
      input: ListLeaveRequestsInput = {},
      signal?: AbortSignal,
    ): Promise<ListOutput<LeaveRequestOutput>> {
      return unwrap(
        await c.get<ListOutput<LeaveRequestOutput>>("/me/leave-requests", {
          query: { ...input },
          signal,
        }),
      );
    },
    /** Team (manager) or all (admin, hr). */
    async listRequests(
      input: ListLeaveRequestsInput = {},
      signal?: AbortSignal,
    ): Promise<ListOutput<LeaveRequestOutput>> {
      return unwrap(
        await c.get<ListOutput<LeaveRequestOutput>>("/leave-requests", {
          query: { ...input },
          signal,
        }),
      );
    },
    /** Pending requests the caller can decide. */
    async inbox(
      input: ListLeaveRequestsInput = {},
      signal?: AbortSignal,
    ): Promise<ListOutput<LeaveRequestOutput>> {
      return unwrap(
        await c.get<ListOutput<LeaveRequestOutput>>("/leave-requests/inbox", {
          query: { ...input },
          signal,
        }),
      );
    },
    /** With the per-day `breakdown`. */
    async getRequest(id: string, signal?: AbortSignal): Promise<LeaveRequestOutput> {
      return unwrap(await c.get<LeaveRequestOutput>(req(id), { signal }));
    },
    async downloadAttachment(id: string): Promise<DownloadResult> {
      return c.download(`${req(id)}/attachment`);
    },
    async approveRequest(id: string, input: ReviewLeaveInput = {}): Promise<LeaveRequestOutput> {
      return unwrap(await c.post<LeaveRequestOutput>(`${req(id)}/approve`, input));
    },
    async rejectRequest(id: string, input: RejectLeaveInput): Promise<LeaveRequestOutput> {
      return unwrap(await c.post<LeaveRequestOutput>(`${req(id)}/reject`, input));
    },
    async cancelRequest(id: string, input: CancelLeaveInput = {}): Promise<LeaveRequestOutput> {
      return unwrap(await c.post<LeaveRequestOutput>(`${req(id)}/cancel`, input));
    },

    // ---- Calendar (FR-5.7) ----
    async calendar(input: LeaveCalendarInput, signal?: AbortSignal): Promise<LeaveCalendarOutput> {
      return unwrap(
        await c.get<LeaveCalendarOutput>("/leave-calendar", { query: { ...input }, signal }),
      );
    },
  };
}
