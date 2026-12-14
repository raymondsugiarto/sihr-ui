/** Helpers of the reports pages (PRD 3.7): default ranges and client-side range validation. */
import { diffDays, endOfMonth, isCivilDate, startOfMonth } from "@hr/core/dates";
import type { MessageKey } from "@hr/core/i18n";

export interface DateRange {
  from: string;
  to: string;
}

/** First to last day of the month of `today` (the default range of every report). */
export function currentMonthRange(today: string): DateRange {
  return { from: startOfMonth(today), to: endOfMonth(today) };
}

export type RangeError =
  | { key: Extract<MessageKey, "reports.range.required" | "reports.range.order"> }
  | { key: "reports.range.tooLong"; max: number };

/** Null when the range is usable; otherwise the message to show (the server enforces the same). */
export function validateRange(range: DateRange, maxDays: number): RangeError | null {
  if (!isCivilDate(range.from) || !isCivilDate(range.to)) return { key: "reports.range.required" };
  const days = diffDays(range.from, range.to);
  if (days < 0) return { key: "reports.range.order" };
  // The range is inclusive: the backend counts `to - from + 1` days.
  if (days + 1 > maxDays) return { key: "reports.range.tooLong", max: maxDays };
  return null;
}

/** Empty selections are left out of the query. */
export function optionalId(value: string | null | undefined): string | undefined {
  return value ? value : undefined;
}

/** Number of width steps of a CSS bar (each step is 5% of the track). */
export const BAR_STEPS = 20;

/**
 * Bar length as a step in 0..BAR_STEPS (tailwind needs literal classes, so no inline widths).
 * A non-zero value always gets at least one step so it stays visible.
 */
export function barStep(value: number, max: number): number {
  if (max <= 0 || value <= 0) return 0;
  return Math.max(1, Math.min(BAR_STEPS, Math.round((value / max) * BAR_STEPS)));
}
