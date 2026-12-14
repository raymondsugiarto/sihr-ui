/**
 * Overtime display helpers (FR-6.x). Minutes are whole minutes; "h:mm" is the payroll-friendly
 * format of the summary. Rounding mirrors the backend (`overtime.Round`) and is only used for
 * the explanation on the rules page — the backend's `paidMinutes` is the authority.
 */
import type {
  OvertimeRequestOutput,
  OvertimeRoundingMode,
  OvertimeSummaryOutput,
} from "@hr/api/merchant";

/** 90 → "1:30", 5 → "0:05", 0 → "0:00", 600 → "10:00". Negative or non-finite values print "0:00". */
export function formatHm(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return "0:00";
  const total = Math.round(minutes);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${h}:${String(m).padStart(2, "0")}`;
}

/** Same rounding as the backend: step 0 keeps the minutes, `down` floors, `nearest` rounds halves up. */
export function roundMinutes(minutes: number, step: number, mode: OvertimeRoundingMode): number {
  if (step <= 0 || minutes <= 0) return minutes;
  return mode === "nearest"
    ? Math.floor((minutes + Math.floor(step / 2)) / step) * step
    : Math.floor(minutes / step) * step;
}

export interface SummaryTotals {
  employees: number;
  requestCount: number;
  computedMinutes: number;
  paidMinutes: number;
}

/** Totals row of the monthly summary, computed client side over every row. */
export function summaryTotals(
  rows: ReadonlyArray<
    Pick<OvertimeSummaryOutput, "requestCount" | "computedMinutes" | "paidMinutes">
  >,
): SummaryTotals {
  return rows.reduce<SummaryTotals>(
    (acc, r) => ({
      employees: acc.employees + 1,
      requestCount: acc.requestCount + r.requestCount,
      computedMinutes: acc.computedMinutes + r.computedMinutes,
      paidMinutes: acc.paidMinutes + r.paidMinutes,
    }),
    { employees: 0, requestCount: 0, computedMinutes: 0, paidMinutes: 0 },
  );
}

/** Whether the paid minutes differ from the requested ones (rounding or verification applied). */
export function isRounded(r: Pick<OvertimeRequestOutput, "minutes" | "paidMinutes">): boolean {
  return r.minutes !== r.paidMinutes;
}

/** "18:00 – 21:30", "22:00 – 01:00 (+1)" when the request crosses midnight. */
export function timeRange(
  r: Pick<OvertimeRequestOutput, "startTime" | "endTime" | "crossesMidnight">,
  nextDayMark = "+1",
): string {
  return `${r.startTime} – ${r.endTime}${r.crossesMidnight ? ` (${nextDayMark})` : ""}`;
}

/** The cancellation note is mandatory when HR cancels an approved request. */
export function overtimeCancelNoteRequired(r: Pick<OvertimeRequestOutput, "status">): boolean {
  return r.status === "approved";
}

/** Valid yyyy-MM month key. */
export const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
