/** module/roster: shifts, assignments, templates, holidays, publish, team view, warnings. */
import { seg, unwrap, type ApiClient } from "../core/client";
import type { ListOutput, PaginationInput } from "../core/types";

export type AssignmentType = "shift" | "day_off" | "holiday";
export type AssignmentStatus = "draft" | "published";
export type WarningCode =
  | "overlap"
  | "min_rest"
  | "max_daily_hours"
  | "max_weekly_hours"
  | "holiday_conflict"
  | "inactive_shift"
  | "leave_conflict";

// ---- Shifts ----

/** `endTime <= startTime` means the shift crosses midnight. */
export interface CreateShiftInput {
  code: string;
  name: string;
  /** "HH:MM" */
  startTime: string;
  /** "HH:MM" */
  endTime: string;
  breakMinutes: number;
  /** "#RRGGBB" */
  color?: string;
  isActive?: boolean;
}
export type UpdateShiftInput = CreateShiftInput;

export interface ListShiftsInput extends PaginationInput {
  search?: string;
  activeOnly?: boolean;
}

export interface ShiftOutput {
  id: string;
  code: string;
  name: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  color: string;
  isActive: boolean;
  crossesMidnight: boolean;
  durationMinutes: number;
  workMinutes: number;
  createdAt: string;
  updatedAt: string;
}

// ---- Holidays ----

export interface CreateHolidayInput {
  date: string;
  name: string;
}
export type UpdateHolidayInput = CreateHolidayInput;

export interface ListHolidaysInput {
  year?: number;
  startDate?: string;
  endDate?: string;
}

export interface HolidayOutput {
  id: string;
  date: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

// ---- Assignments ----

/** Max 62 days per request. */
export interface RangeInput {
  startDate: string;
  endDate: string;
}

export interface ListAssignmentsInput extends RangeInput {
  employeeId?: string;
  departmentId?: string;
  status?: AssignmentStatus;
}

export interface AssignInput {
  employeeId: string;
  date: string;
  type: AssignmentType;
  /** Required when type = shift. */
  shiftId?: string;
  note?: string;
}

export interface BulkAssignInput {
  employeeIds: string[];
  startDate: string;
  endDate: string;
  /** ISO weekdays 1..7; empty = every day. */
  weekdays?: number[];
  type: AssignmentType;
  shiftId?: string;
  overwrite: boolean;
}

export interface CopyWeekInput {
  sourceWeekStart: string;
  targetWeekStart: string;
  employeeIds?: string[];
  overwrite: boolean;
}

export interface PublishInput {
  startDate: string;
  endDate: string;
  employeeIds?: string[];
}

export interface AssignmentOutput {
  id: string;
  employeeId: string;
  date: string;
  type: AssignmentType;
  shiftId: string | null;
  shift: ShiftOutput | null;
  /** UTC instant of the shift start (tenant-local start time on `date`). */
  startsAt: string | null;
  /** UTC instant of the shift end (next day for cross-midnight shifts). */
  endsAt: string | null;
  status: AssignmentStatus;
  publishedAt: string | null;
  note: string;
  source: string;
  updatedAt: string;
}

/** Roster reads: assignments + holidays in the range + the tenant time zone. */
export interface RosterOutput extends ListOutput<AssignmentOutput> {
  holidays: HolidayOutput[];
  timezone: string;
}

export interface WarningOutput {
  employeeId: string;
  date: string;
  code: WarningCode;
  message: string;
}

/** Every roster write returns what changed plus non-blocking warnings. */
export interface ChangeOutput {
  items: AssignmentOutput[];
  created: number;
  updated: number;
  skipped: number;
  warnings: WarningOutput[];
}

export interface PublishOutput {
  published: number;
  employeesNotified: number;
}

// ---- Templates ----

export interface TemplateDayInput {
  /** 0 .. cycleDays-1 */
  dayIndex: number;
  type: "shift" | "day_off";
  shiftId?: string;
}

export interface CreateTemplateInput {
  name: string;
  description?: string;
  /** 1 .. 56 */
  cycleDays: number;
  days: TemplateDayInput[];
}
export type UpdateTemplateInput = CreateTemplateInput;

export interface ApplyTemplateInput {
  employeeIds: string[];
  startDate: string;
  endDate: string;
  /** Day 0 of the cycle (default startDate). */
  anchorDate?: string;
  overwrite: boolean;
}

export interface TemplateDayOutput {
  dayIndex: number;
  type: "shift" | "day_off";
  shiftId: string | null;
}

export interface TemplateOutput {
  id: string;
  name: string;
  description: string;
  cycleDays: number;
  days: TemplateDayOutput[];
  createdAt: string;
  updatedAt: string;
}

export function createShiftApi(c: ApiClient) {
  const byId = (id: string) => `/shifts/${seg(id)}`;
  return {
    async list(
      input: ListShiftsInput = {},
      signal?: AbortSignal,
    ): Promise<ListOutput<ShiftOutput>> {
      return unwrap(
        await c.get<ListOutput<ShiftOutput>>("/shifts", { query: { ...input }, signal }),
      );
    },
    async get(id: string): Promise<ShiftOutput> {
      return unwrap(await c.get<ShiftOutput>(byId(id)));
    },
    async create(input: CreateShiftInput): Promise<ShiftOutput> {
      return unwrap(await c.post<ShiftOutput>("/shifts", input));
    },
    async update(id: string, input: UpdateShiftInput): Promise<ShiftOutput> {
      return unwrap(await c.put<ShiftOutput>(byId(id), input));
    },
    async remove(id: string): Promise<void> {
      await c.delete(byId(id));
    },
  };
}

export function createHolidayApi(c: ApiClient) {
  const byId = (id: string) => `/holidays/${seg(id)}`;
  return {
    async list(input: ListHolidaysInput, signal?: AbortSignal): Promise<ListOutput<HolidayOutput>> {
      return unwrap(
        await c.get<ListOutput<HolidayOutput>>("/holidays", { query: { ...input }, signal }),
      );
    },
    async create(input: CreateHolidayInput): Promise<HolidayOutput> {
      return unwrap(await c.post<HolidayOutput>("/holidays", input));
    },
    async update(id: string, input: UpdateHolidayInput): Promise<HolidayOutput> {
      return unwrap(await c.put<HolidayOutput>(byId(id), input));
    },
    async remove(id: string): Promise<void> {
      await c.delete(byId(id));
    },
  };
}

export function createRosterApi(c: ApiClient) {
  return {
    async list(input: ListAssignmentsInput, signal?: AbortSignal): Promise<RosterOutput> {
      return unwrap(
        await c.get<RosterOutput>("/roster-assignments", { query: { ...input }, signal }),
      );
    },
    /** Managers: direct reports, published only. HR/admin: everyone. */
    async team(input: ListAssignmentsInput, signal?: AbortSignal): Promise<RosterOutput> {
      return unwrap(await c.get<RosterOutput>("/team/roster", { query: { ...input }, signal }));
    },
    async assign(input: AssignInput): Promise<ChangeOutput> {
      return unwrap(await c.post<ChangeOutput>("/roster-assignments", input));
    },
    async bulkAssign(input: BulkAssignInput): Promise<ChangeOutput> {
      return unwrap(await c.post<ChangeOutput>("/roster-assignments/bulk", input));
    },
    async copyWeek(input: CopyWeekInput): Promise<ChangeOutput> {
      return unwrap(await c.post<ChangeOutput>("/roster-assignments/copy-week", input));
    },
    async publish(input: PublishInput): Promise<PublishOutput> {
      return unwrap(await c.post<PublishOutput>("/roster-assignments/publish", input));
    },
    async remove(id: string): Promise<void> {
      await c.delete(`/roster-assignments/${seg(id)}`);
    },
  };
}

export function createRosterTemplateApi(c: ApiClient) {
  const byId = (id: string) => `/roster-templates/${seg(id)}`;
  return {
    async list(
      input: PaginationInput = {},
      signal?: AbortSignal,
    ): Promise<ListOutput<TemplateOutput>> {
      return unwrap(
        await c.get<ListOutput<TemplateOutput>>("/roster-templates", {
          query: { ...input },
          signal,
        }),
      );
    },
    async get(id: string): Promise<TemplateOutput> {
      return unwrap(await c.get<TemplateOutput>(byId(id)));
    },
    async create(input: CreateTemplateInput): Promise<TemplateOutput> {
      return unwrap(await c.post<TemplateOutput>("/roster-templates", input));
    },
    async update(id: string, input: UpdateTemplateInput): Promise<TemplateOutput> {
      return unwrap(await c.put<TemplateOutput>(byId(id), input));
    },
    async remove(id: string): Promise<void> {
      await c.delete(byId(id));
    },
    async apply(id: string, input: ApplyTemplateInput): Promise<ChangeOutput> {
      return unwrap(await c.post<ChangeOutput>(`${byId(id)}/apply`, input));
    },
  };
}
