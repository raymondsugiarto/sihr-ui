/**
 * Roster grid helpers (FR-4.1/4.2). Dates are tenant-local civil dates; shift times are tenant-
 * local "HH:MM"; `startsAt`/`endsAt` from the backend are UTC instants.
 */
import type { AssignmentOutput, HolidayOutput, ShiftOutput, WarningOutput } from "@hr/api/merchant";
import {
  addDays,
  addMonths,
  eachDay,
  endOfIsoWeek,
  endOfMonth,
  startOfIsoWeek,
  startOfMonth,
} from "@hr/core/dates";
import { civilDateInZone, formatTime } from "@hr/core/format";

export type RosterView = "week" | "month";

/** The backend accepts at most 62 days per roster request. */
export const MAX_RANGE_DAYS = 62;

export interface RosterRange {
  startDate: string;
  endDate: string;
  days: string[];
}

export function rosterRange(anchor: string, view: RosterView): RosterRange {
  const startDate = view === "week" ? startOfIsoWeek(anchor) : startOfMonth(anchor);
  const endDate = view === "week" ? endOfIsoWeek(anchor) : endOfMonth(anchor);
  return { startDate, endDate, days: eachDay(startDate, endDate) };
}

/** Moves the anchor one period back/forward. */
export function shiftAnchor(anchor: string, view: RosterView, step: number): string {
  return view === "week" ? addDays(startOfIsoWeek(anchor), 7 * step) : addMonths(anchor, step);
}

export function previousWeekStart(weekStart: string): string {
  return addDays(startOfIsoWeek(weekStart), -7);
}

export const cellKey = (employeeId: string, date: string) => `${employeeId}|${date}`;

/** employee|date → assignment (one per employee per date, backend rule). */
export function indexAssignments(items: AssignmentOutput[]): Map<string, AssignmentOutput> {
  const m = new Map<string, AssignmentOutput>();
  for (const a of items) m.set(cellKey(a.employeeId, a.date), a);
  return m;
}

/** employee|date → warnings. */
export function indexWarnings(warnings: WarningOutput[]): Map<string, WarningOutput[]> {
  const m = new Map<string, WarningOutput[]>();
  for (const w of warnings) {
    const k = cellKey(w.employeeId, w.date);
    const list = m.get(k);
    if (list) list.push(w);
    else m.set(k, [w]);
  }
  return m;
}

/** Replaces the warnings of the cells touched by a write (the write's own result is authoritative). */
export function mergeWarnings(
  previous: WarningOutput[],
  touched: Array<{ employeeId: string; date: string }>,
  fresh: WarningOutput[],
): WarningOutput[] {
  const keys = new Set(touched.map((t) => cellKey(t.employeeId, t.date)));
  for (const w of fresh) keys.add(cellKey(w.employeeId, w.date));
  return [...previous.filter((w) => !keys.has(cellKey(w.employeeId, w.date))), ...fresh];
}

export function holidayMap(holidays: HolidayOutput[]): Map<string, string> {
  return new Map(holidays.map((h) => [h.date, h.name]));
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number) as [number, number];
  return h * 60 + m;
}

/** A shift whose end is at or before its start runs past midnight (backend rule). */
export function crossesMidnight(startTime: string, endTime: string): boolean {
  return toMinutes(endTime) <= toMinutes(startTime);
}

/** Total span in minutes (cross-midnight adds 24 h; equal start/end = a 24 h shift). */
export function shiftSpanMinutes(startTime: string, endTime: string): number {
  const span = toMinutes(endTime) - toMinutes(startTime);
  return span <= 0 ? span + 24 * 60 : span;
}

/** Worked minutes = span − break (never negative). */
export function shiftWorkMinutes(startTime: string, endTime: string, breakMinutes: number): number {
  return Math.max(0, shiftSpanMinutes(startTime, endTime) - breakMinutes);
}

/** "22:00–06:00 +1" for night shifts. */
export function shiftTimeLabel(shift: Pick<ShiftOutput, "startTime" | "endTime">): string {
  const next = crossesMidnight(shift.startTime, shift.endTime) ? " +1" : "";
  return `${shift.startTime}–${shift.endTime}${next}`;
}

/**
 * Display times of an assignment in the tenant zone from its UTC window. `endsNextDay` is true
 * when the shift ends on a later tenant-local date than its work date (cross-midnight).
 */
export function assignmentWindow(
  a: Pick<AssignmentOutput, "date" | "startsAt" | "endsAt">,
  timeZone: string,
): { start: string; end: string; endsNextDay: boolean } | null {
  if (!a.startsAt || !a.endsAt) return null;
  return {
    start: formatTime(a.startsAt, timeZone),
    end: formatTime(a.endsAt, timeZone),
    endsNextDay: civilDateInZone(a.endsAt, timeZone) > a.date,
  };
}

export interface RosterTotals {
  minutes: number;
  shifts: number;
  daysOff: number;
  drafts: number;
}

/** Per-employee totals over the visible range (shift work minutes, days off, unpublished). */
export function employeeTotals(
  employeeId: string,
  days: string[],
  index: Map<string, AssignmentOutput>,
): RosterTotals {
  const t: RosterTotals = { minutes: 0, shifts: 0, daysOff: 0, drafts: 0 };
  for (const d of days) {
    const a = index.get(cellKey(employeeId, d));
    if (!a) continue;
    if (a.status === "draft") t.drafts++;
    if (a.type === "shift" && a.shift) {
      t.shifts++;
      t.minutes += a.shift.workMinutes;
    } else t.daysOff++;
  }
  return t;
}

export function countDrafts(items: AssignmentOutput[]): number {
  return items.filter((a) => a.status === "draft").length;
}

/** Template preview: which cycle day falls on `date` for a cycle anchored at `anchor`. */
export function cycleIndex(anchor: string, date: string, cycleDays: number): number {
  const diff = Math.round(
    (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${anchor}T00:00:00Z`)) / 86_400_000,
  );
  return ((diff % cycleDays) + cycleDays) % cycleDays;
}
