import type { DayOutput } from "@hr/api/merchant";

export interface DaySummary {
  present: number;
  late: number;
  absent: number;
  pending: number;
  scheduled: number;
}

/** Counts for the daily list header (late is a subset of present). */
export function summarizeDays(days: Pick<DayOutput, "status" | "isLate">[]): DaySummary {
  const s: DaySummary = { present: 0, late: 0, absent: 0, pending: 0, scheduled: 0 };
  for (const d of days) {
    if (d.status === "present") s.present++;
    if (d.isLate) s.late++;
    if (d.status === "absent") s.absent++;
    if (d.status === "pending_approval") s.pending++;
    if (d.status === "scheduled") s.scheduled++;
  }
  return s;
}
