"use client";

import * as React from "react";
import {
  ATTENDANCE_SUMMARY_MAX_DAYS,
  type AttendanceSummaryCounters,
  type AttendanceSummaryRowOutput,
} from "@hr/api/merchant";
import type { ExportFormat } from "@hr/api/core";
import { useI18n } from "@hr/core/i18n";
import { formatNumber } from "@hr/core/format";
import { Card, CardContent } from "@hr/ui/components/card";
import { PageHeader } from "@hr/ui/components/page-header";
import { PaginationBar } from "@hr/ui/components/pagination-bar";
import type { SelectOption } from "@hr/ui/components/search-select";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { ExportButtons } from "@/components/export-buttons";
import { EmployeeCell } from "@/components/leave/leave-parts";
import {
  ColHead,
  DateRangeFields,
  DepartmentField,
  EmployeeField,
  RangeErrorText,
  useReportExport,
} from "@/components/reports/report-parts";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";
import { formatHm } from "@/lib/overtime";
import { currentMonthRange, optionalId, validateRange, type DateRange } from "@/lib/reports";

const PAGE_SIZE = 50;

function counterCells(c: AttendanceSummaryCounters, locale: "en" | "id") {
  const n = (v: number) => formatNumber(v, locale);
  return [
    n(c.scheduledDays),
    n(c.presentDays),
    n(c.lateCount),
    n(c.lateMinutes),
    n(c.earlyLeaveCount),
    n(c.earlyLeaveMinutes),
    n(c.absentDays),
    n(c.leaveDays),
    n(c.pendingDays),
    n(c.missingClockOuts),
    formatHm(c.workedMinutes),
  ];
}

/** PRD 3.7 attendance summary per employee over a date range (max 62 days), with export. */
export function AttendanceReportView() {
  const { t, locale } = useI18n();
  const fmt = useFormat();
  const exportReport = useReportExport("attendance-summary");
  const [range, setRange] = React.useState<DateRange>(() => currentMonthRange(fmt.today()));
  const [departmentId, setDepartmentId] = React.useState("");
  const [employee, setEmployee] = React.useState<SelectOption | null>(null);
  const [page, setPage] = React.useState(1);

  const rangeError = validateRange(range, ATTENDANCE_SUMMARY_MAX_DAYS);
  const valid = rangeError === null;
  const filters = React.useMemo(
    () => ({
      from: range.from,
      to: range.to,
      departmentId: optionalId(departmentId),
      employeeId: optionalId(employee?.value),
    }),
    [range, departmentId, employee],
  );

  const load = React.useCallback(
    (signal: AbortSignal) =>
      valid
        ? api.reports.attendanceSummary({ ...filters, page, pageSize: PAGE_SIZE }, signal)
        : new Promise<never>(() => undefined),
    [valid, filters, page],
  );
  const { state, reload } = useApiResource(load, t("reports.loadFailed"));

  /** Any filter change goes back to the first page. */
  const filtered =
    <A,>(set: (v: A) => void) =>
    (v: A) => {
      set(v);
      setPage(1);
    };

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  const exportAs = (format: ExportFormat) =>
    exportReport(format, () => api.reports.exportAttendanceSummary(filters, format));

  return (
    <>
      <PageHeader
        title={t("nav.reportAttendance")}
        description={t("reports.hub.attendance")}
        actions={<ExportButtons onExport={exportAs} disabled={!valid} />}
      />
      <Card>
        <CardContent className="space-y-4">
          <form
            aria-label={t("reports.filters")}
            className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
            onSubmit={(e) => e.preventDefault()}
          >
            <DateRangeFields prefix="ar" range={range} onChange={filtered(setRange)} />
            <DepartmentField
              prefix="ar"
              value={departmentId}
              onChange={filtered(setDepartmentId)}
            />
            <EmployeeField prefix="ar" value={employee} onChange={filtered(setEmployee)} />
          </form>
          <RangeErrorText error={rangeError} />
          {!valid ? null : state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" || state.kind === "notFound" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.data.items.length === 0 ? (
            <EmptyState message={t("reports.empty")} />
          ) : (
            <>
              <Table>
                <TableCaption className="sr-only">{t("reports.attendance.caption")}</TableCaption>
                <TableHeader>
                  <TableRow>
                    <ColHead>{t("reports.col.employee")}</ColHead>
                    <ColHead>{t("reports.col.department")}</ColHead>
                    <ColHead numeric>{t("reports.attendance.scheduled")}</ColHead>
                    <ColHead numeric>{t("reports.attendance.present")}</ColHead>
                    <ColHead numeric>{t("reports.attendance.late")}</ColHead>
                    <ColHead numeric>{t("reports.attendance.lateMinutes")}</ColHead>
                    <ColHead numeric>{t("reports.attendance.earlyLeave")}</ColHead>
                    <ColHead numeric>{t("reports.attendance.earlyLeaveMinutes")}</ColHead>
                    <ColHead numeric>{t("reports.attendance.absent")}</ColHead>
                    <ColHead numeric>{t("reports.attendance.leave")}</ColHead>
                    <ColHead numeric>{t("reports.attendance.pending")}</ColHead>
                    <ColHead numeric>{t("reports.attendance.missingClockOut")}</ColHead>
                    <ColHead numeric>{t("reports.attendance.worked")}</ColHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.data.items.map((r: AttendanceSummaryRowOutput) => (
                    <TableRow key={r.employeeId} className="tabular-nums">
                      <TableCell scope="row">
                        <EmployeeCell name={r.employeeName} number={r.employeeNumber} />
                      </TableCell>
                      <TableCell>{r.departmentName || "—"}</TableCell>
                      {counterCells(r, locale).map((v, i) => (
                        <TableCell key={i} className="text-right">
                          {v}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow className="font-medium tabular-nums">
                    <TableCell colSpan={2}>
                      {t("reports.attendance.total", { count: state.data.totals.employees })}
                    </TableCell>
                    {counterCells(state.data.totals, locale).map((v, i) => (
                      <TableCell key={i} className="text-right">
                        {v}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableFooter>
              </Table>
              <PaginationBar
                page={state.data.pagination.page}
                totalPages={state.data.pagination.totalPages}
                totalItems={state.data.pagination.totalItems}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>
    </>
  );
}
