/**
 * Leave display helpers (FR-5.x). Dates are tenant-local civil dates ("YYYY-MM-DD"), "today" is the
 * tenant's today; day counts are the backend's working-day units (whole or half days).
 */
import type {
  LeaveCalendarDayOutput,
  LeaveCalendarEntryOutput,
  LeaveRequestOutput,
  TenantRole,
} from "@hr/api/merchant";
import { addDays, endOfIsoWeek, endOfMonth, startOfIsoWeek, startOfMonth } from "@hr/core/dates";

/** "1", "0.5", "2.5" — quotas and day counts move in steps of 0.5. */
export function formatUnits(n: number): string {
  if (!Number.isFinite(n)) return "—";
  return String(Math.round(n * 100) / 100);
}

/** Which ends of a request are half days. A single-day request is a half day with `start` alone. */
export function halfDayParts(
  r: Pick<LeaveRequestOutput, "startDate" | "endDate" | "startHalfDay" | "endHalfDay">,
): Array<"start" | "end"> {
  const parts: Array<"start" | "end"> = [];
  if (r.startHalfDay) parts.push("start");
  if (r.endHalfDay && r.endDate !== r.startDate) parts.push("end");
  return parts;
}

/** The request starts after `today` (the backend only lets HR cancel approved leave that has not started). */
export function isUpcoming(r: Pick<LeaveRequestOutput, "startDate">, today: string): boolean {
  return r.startDate > today;
}

/** HR / admin may cancel pending or upcoming approved requests; the note is then mandatory for approved. */
export function canCancelRequest(
  role: TenantRole | null | undefined,
  r: Pick<LeaveRequestOutput, "status" | "startDate">,
  today: string,
): boolean {
  if (role !== "tenant_admin" && role !== "hr") return false;
  if (r.status === "pending") return true;
  return r.status === "approved" && isUpcoming(r, today);
}

/** The cancellation note is mandatory when HR cancels an approved request. */
export function cancelNoteRequired(r: Pick<LeaveRequestOutput, "status">): boolean {
  return r.status === "approved";
}

/** Pending requests can be decided (the backend still checks who may approve). */
export function canDecideRequest(r: Pick<LeaveRequestOutput, "status">): boolean {
  return r.status === "pending";
}

/** Balance year of a request (its start date). */
export function requestYear(r: Pick<LeaveRequestOutput, "startDate">): number {
  return Number(r.startDate.slice(0, 4));
}

/** Years offered by the balance / allocation pickers: two back, one ahead. */
export function yearOptions(today: string): number[] {
  const y = Number(today.slice(0, 4));
  return [y + 1, y, y - 1, y - 2];
}

// ---- Calendar grid ----

/** Weeks (Mon..Sun) covering the month of `anchor`; days outside the month are flagged. */
export interface CalendarCell {
  date: string;
  inMonth: boolean;
}

export function monthWeeks(anchor: string): CalendarCell[][] {
  const first = startOfMonth(anchor);
  const last = endOfMonth(anchor);
  const weeks: CalendarCell[][] = [];
  for (let ws = startOfIsoWeek(first); ws <= endOfIsoWeek(last); ws = addDays(ws, 7)) {
    weeks.push(
      Array.from({ length: 7 }, (_, i) => {
        const date = addDays(ws, i);
        return { date, inMonth: date >= first && date <= last };
      }),
    );
  }
  return weeks;
}

/** The date range to request for the visible grid (≤ 42 days, within the backend's 93-day cap). */
export function calendarRange(anchor: string): { startDate: string; endDate: string } {
  return {
    startDate: startOfIsoWeek(startOfMonth(anchor)),
    endDate: endOfIsoWeek(endOfMonth(anchor)),
  };
}

/** date → entries (approved first, then pending, then by employee name). */
export function indexCalendar(
  days: LeaveCalendarDayOutput[],
): Map<string, LeaveCalendarEntryOutput[]> {
  const m = new Map<string, LeaveCalendarEntryOutput[]>();
  for (const d of days) {
    const entries = [...d.entries].sort(
      (a, b) =>
        Number(a.status === "pending") - Number(b.status === "pending") ||
        a.employeeName.localeCompare(b.employeeName),
    );
    m.set(d.date, entries);
  }
  return m;
}

export const LEAVE_TONES = [
  "bg-info/15 text-info border-info/40",
  "bg-success/15 text-success border-success/40",
  "bg-warning/20 text-warning-foreground border-warning/50 dark:text-warning",
  "bg-primary/10 text-primary border-primary/40",
  "bg-secondary text-secondary-foreground border-border",
] as const;

/** Stable colour class per leave type code (hash), so a type keeps its colour across months. */
export function leaveToneIndex(code: string): number {
  let h = 0;
  for (const ch of code) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % LEAVE_TONES.length;
}

export function leaveTone(code: string): string {
  return LEAVE_TONES[leaveToneIndex(code)] ?? LEAVE_TONES[0];
}
