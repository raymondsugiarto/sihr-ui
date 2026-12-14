"use client";

import * as React from "react";
import type { LeaveCalendarEntryOutput } from "@hr/api/merchant";
import { formatCivilDate } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { cn } from "@hr/ui/lib/utils";
import { leaveTone, type CalendarCell } from "@/lib/leave";

/** Entries shown per day before the "+N more" button. */
const VISIBLE = 3;

export function LeaveChip({
  entry,
  onClick,
  className,
}: {
  entry: LeaveCalendarEntryOutput;
  onClick?: () => void;
  className?: string;
}) {
  const { t } = useI18n();
  const pending = entry.status === "pending";
  const half = entry.units < 1;
  return (
    <button
      type="button"
      onClick={onClick}
      title={`${entry.employeeName} · ${entry.leaveTypeName}${pending ? ` (${t("leave.calendar.pendingTag")})` : ""}`}
      className={cn(
        "text-caption focus-visible:ring-ring/50 flex min-h-6 w-full min-w-0 items-center gap-1 rounded border px-1.5 py-0.5 text-left outline-none focus-visible:ring-3",
        leaveTone(entry.leaveTypeCode),
        pending && "border-dashed italic",
        className,
      )}
    >
      <span className="truncate font-medium">{entry.employeeName}</span>
      <span className="shrink-0 opacity-80">
        {entry.leaveTypeCode}
        {half ? ` ½` : ""}
        {pending ? ` ?` : ""}
      </span>
    </button>
  );
}

interface LeaveCalendarGridProps {
  weeks: CalendarCell[][];
  entries: Map<string, LeaveCalendarEntryOutput[]>;
  today: string;
  onOpenRequest: (requestId: string) => void;
  onOpenDay: (date: string) => void;
}

/** Month grid (Mon..Sun) with the people on leave per day. */
export function LeaveCalendarGrid({
  weeks,
  entries,
  today,
  onOpenRequest,
  onOpenDay,
}: LeaveCalendarGridProps) {
  const { t, locale } = useI18n();
  const header = weeks[0] ?? [];
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="text-small w-full min-w-[52rem] table-fixed border-collapse">
        <thead>
          <tr className="bg-muted/50">
            {header.map((c) => (
              <th
                key={c.date}
                scope="col"
                className="text-text-muted border-b px-2 py-2 text-left text-xs font-medium"
              >
                {formatCivilDate(c.date, locale, "weekday")}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]?.date}>
              {week.map((cell) => {
                const list = entries.get(cell.date) ?? [];
                const extra = list.length - VISIBLE;
                return (
                  <td
                    key={cell.date}
                    aria-label={t("leave.calendar.dayLabel", {
                      date: formatCivilDate(cell.date, locale, "long"),
                      n: list.length,
                    })}
                    className={cn(
                      "h-28 border-r border-b p-1 align-top last:border-r-0",
                      !cell.inMonth && "bg-muted/30 text-text-muted",
                    )}
                  >
                    <div
                      className={cn(
                        "text-caption mb-1 w-fit rounded px-1 tabular-nums",
                        cell.date === today && "bg-primary text-primary-foreground font-semibold",
                      )}
                    >
                      {Number(cell.date.slice(8))}
                    </div>
                    <div className="flex flex-col gap-0.5">
                      {list.slice(0, VISIBLE).map((e) => (
                        <LeaveChip
                          key={`${e.requestId}-${e.employeeId}`}
                          entry={e}
                          onClick={() => onOpenRequest(e.requestId)}
                        />
                      ))}
                      {extra > 0 ? (
                        <button
                          type="button"
                          onClick={() => onOpenDay(cell.date)}
                          className="text-caption text-primary rounded px-1 text-left underline-offset-4 hover:underline"
                        >
                          {t("leave.calendar.more", { n: extra })}
                        </button>
                      ) : null}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
