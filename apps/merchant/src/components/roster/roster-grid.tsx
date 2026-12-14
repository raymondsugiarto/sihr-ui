"use client";

import * as React from "react";
import { PlusIcon, TriangleAlertIcon } from "lucide-react";
import type { AssignmentOutput, EmployeeOutput, WarningOutput } from "@hr/api/merchant";
import { formatCivilDate, formatMinutes } from "@hr/core/format";
import { isoWeekday } from "@hr/core/dates";
import { useI18n } from "@hr/core/i18n";
import { Checkbox } from "@hr/ui/components/checkbox";
import { Tooltip, TooltipContent, TooltipTrigger } from "@hr/ui/components/tooltip";
import { cn } from "@hr/ui/lib/utils";
import { cellKey, employeeTotals } from "@/lib/roster";
import { AssignmentChip } from "./shift-chip";

export interface RosterGridProps {
  employees: Pick<EmployeeOutput, "id" | "fullName" | "employeeNumber">[];
  days: string[];
  assignments: Map<string, AssignmentOutput>;
  holidays: Map<string, string>;
  warnings?: Map<string, WarningOutput[]>;
  today: string;
  /** Tenant working days (ISO weekdays); other days are shaded. */
  workingDays?: number[];
  /** Click handler for an editable cell (planner). Omit for a read-only grid. */
  onCellClick?: (employeeId: string, date: string) => void;
  selected?: Set<string>;
  onToggleSelected?: (employeeId: string) => void;
  onToggleAll?: () => void;
  hideStatus?: boolean;
  /** Compact columns for the month view. */
  compact?: boolean;
}

/** Employees × days roster grid (FR-4.2). */
export function RosterGrid({
  employees,
  days,
  assignments,
  holidays,
  warnings,
  today,
  workingDays,
  onCellClick,
  selected,
  onToggleSelected,
  onToggleAll,
  hideStatus,
  compact,
}: RosterGridProps) {
  const { t, locale } = useI18n();
  const selectable = !!selected && !!onToggleSelected;
  const allSelected =
    selectable && employees.length > 0 && employees.every((e) => selected.has(e.id));

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="text-small w-max min-w-full border-collapse">
        <thead>
          <tr className="bg-muted/50">
            <th
              scope="col"
              className="bg-muted sticky left-0 z-10 min-w-56 border-b px-3 py-2 text-left font-medium"
            >
              <div className="flex items-center gap-2">
                {selectable ? (
                  <Checkbox
                    checked={allSelected}
                    onCheckedChange={() => onToggleAll?.()}
                    aria-label={t("roster.selectAll")}
                  />
                ) : null}
                {t("attendance.employee")}
              </div>
            </th>
            {days.map((d) => {
              const holiday = holidays.get(d);
              const off = workingDays ? !workingDays.includes(isoWeekday(d)) : false;
              return (
                <th
                  key={d}
                  scope="col"
                  className={cn(
                    "border-b border-l px-1 py-2 text-center font-medium",
                    compact ? "min-w-14" : "min-w-28",
                    (holiday || off) && "bg-muted",
                    d === today && "bg-primary/10",
                  )}
                >
                  <div className="text-caption text-text-muted uppercase">
                    {formatCivilDate(d, locale, "weekday")}
                  </div>
                  <div className="tabular-nums">
                    {compact ? d.slice(8) : formatCivilDate(d, locale, "dayMonth")}
                  </div>
                  {holiday ? (
                    <div className="text-caption text-danger truncate" title={holiday}>
                      {compact ? "●" : holiday}
                    </div>
                  ) : null}
                </th>
              );
            })}
            <th scope="col" className="min-w-20 border-b border-l px-2 py-2 text-right font-medium">
              {t("roster.total")}
            </th>
          </tr>
        </thead>
        <tbody>
          {employees.map((e) => {
            const totals = employeeTotals(e.id, days, assignments);
            return (
              <tr key={e.id} className="hover:bg-muted/30">
                <th
                  scope="row"
                  className="bg-background sticky left-0 z-10 border-b px-3 py-1.5 text-left font-normal"
                >
                  <div className="flex items-center gap-2">
                    {selectable ? (
                      <Checkbox
                        checked={selected.has(e.id)}
                        onCheckedChange={() => onToggleSelected(e.id)}
                        aria-label={t("roster.selectEmployee", { name: e.fullName })}
                      />
                    ) : null}
                    <div className="min-w-0">
                      <div className="truncate font-medium">{e.fullName}</div>
                      <div className="text-caption text-text-muted font-mono">
                        {e.employeeNumber}
                      </div>
                    </div>
                  </div>
                </th>
                {days.map((d) => {
                  const a = assignments.get(cellKey(e.id, d));
                  const w = warnings?.get(cellKey(e.id, d));
                  const label = a
                    ? a.type === "shift" && a.shift
                      ? `${a.shift.name} ${a.shift.startTime}-${a.shift.endTime}`
                      : a.type === "holiday"
                        ? t("roster.holiday")
                        : t("roster.dayOff")
                    : t("roster.unassigned");
                  const content = (
                    <>
                      {a ? (
                        <AssignmentChip assignment={a} hideStatus={hideStatus} />
                      ) : onCellClick ? (
                        <PlusIcon
                          aria-hidden
                          className="text-text-muted mx-auto size-3 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                        />
                      ) : (
                        <span className="text-text-muted block text-center">·</span>
                      )}
                      {w && w.length > 0 ? (
                        <Tooltip>
                          <TooltipTrigger
                            render={<span className="text-warning absolute top-0.5 right-0.5" />}
                            aria-label={w.map((x) => t(`warning.${x.code}`)).join(", ")}
                          >
                            <TriangleAlertIcon aria-hidden className="size-3" />
                          </TooltipTrigger>
                          <TooltipContent>
                            {w.map((x) => (
                              <div key={x.code}>{x.message || t(`warning.${x.code}`)}</div>
                            ))}
                          </TooltipContent>
                        </Tooltip>
                      ) : null}
                    </>
                  );
                  const cellClass = cn(
                    "group relative flex h-full min-h-12 w-full items-center rounded-sm px-1.5 py-1",
                    a?.status === "draft" && !hideStatus && "border border-dashed border-border",
                    a?.type !== "shift" && a && "bg-muted",
                    w && w.length > 0 && "ring-1 ring-warning",
                  );
                  return (
                    <td
                      key={d}
                      className={cn(
                        "border-b border-l p-0.5 align-top",
                        d === today && "bg-primary/5",
                        holidays.has(d) && !a && "bg-muted/50",
                      )}
                    >
                      {onCellClick ? (
                        <button
                          type="button"
                          onClick={() => onCellClick(e.id, d)}
                          aria-label={`${e.fullName}, ${formatCivilDate(d, locale, "long")}: ${label}`}
                          className={cn(
                            cellClass,
                            "hover:bg-accent focus-visible:ring-ring/50 outline-none focus-visible:ring-3",
                          )}
                        >
                          {content}
                        </button>
                      ) : (
                        <div className={cellClass} aria-label={label}>
                          {content}
                        </div>
                      )}
                    </td>
                  );
                })}
                <td className="border-b border-l px-2 py-1.5 text-right tabular-nums">
                  <div>{formatMinutes(totals.minutes)}</div>
                  <div className="text-caption text-text-muted">
                    {t("roster.shiftCount", { count: totals.shifts })}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
