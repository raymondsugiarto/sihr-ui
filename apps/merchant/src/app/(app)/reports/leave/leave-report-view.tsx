"use client";

import * as React from "react";
import { LEAVE_SUMMARY_MAX_DAYS } from "@hr/api/merchant";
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
  LeaveTypeField,
  RangeErrorText,
  useReportExport,
} from "@/components/reports/report-parts";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";
import { currentMonthRange, optionalId, validateRange, type DateRange } from "@/lib/reports";

const PAGE_SIZE = 50;

/** PRD 3.7 leave summary per employee and leave type over a date range (max 366 days), with export. */
export function LeaveReportView() {
  const { t, locale } = useI18n();
  const fmt = useFormat();
  const exportReport = useReportExport("leave-summary");
  const n = (v: number) => formatNumber(v, locale);
  const [range, setRange] = React.useState<DateRange>(() => currentMonthRange(fmt.today()));
  const [leaveTypeId, setLeaveTypeId] = React.useState("");
  const [departmentId, setDepartmentId] = React.useState("");
  const [employee, setEmployee] = React.useState<SelectOption | null>(null);
  const [page, setPage] = React.useState(1);

  const rangeError = validateRange(range, LEAVE_SUMMARY_MAX_DAYS);
  const valid = rangeError === null;
  const filters = React.useMemo(
    () => ({
      from: range.from,
      to: range.to,
      leaveTypeId: optionalId(leaveTypeId),
      departmentId: optionalId(departmentId),
      employeeId: optionalId(employee?.value),
    }),
    [range, leaveTypeId, departmentId, employee],
  );

  const load = React.useCallback(
    (signal: AbortSignal) =>
      valid
        ? api.reports.leaveSummary({ ...filters, page, pageSize: PAGE_SIZE }, signal)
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
    exportReport(format, () => api.reports.exportLeaveSummary(filters, format));

  return (
    <>
      <PageHeader
        title={t("nav.reportLeave")}
        description={t("reports.hub.leave")}
        actions={<ExportButtons onExport={exportAs} disabled={!valid} />}
      />
      <Card>
        <CardContent className="space-y-4">
          <form
            aria-label={t("reports.filters")}
            className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
            onSubmit={(e) => e.preventDefault()}
          >
            <DateRangeFields prefix="lr" range={range} onChange={filtered(setRange)} />
            <LeaveTypeField prefix="lr" value={leaveTypeId} onChange={filtered(setLeaveTypeId)} />
            <DepartmentField
              prefix="lr"
              value={departmentId}
              onChange={filtered(setDepartmentId)}
            />
            <EmployeeField prefix="lr" value={employee} onChange={filtered(setEmployee)} />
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
                <TableCaption className="sr-only">{t("reports.leave.caption")}</TableCaption>
                <TableHeader>
                  <TableRow>
                    <ColHead>{t("reports.col.employee")}</ColHead>
                    <ColHead>{t("reports.col.department")}</ColHead>
                    <ColHead>{t("reports.leave.type")}</ColHead>
                    <ColHead numeric>{t("reports.leave.pending")}</ColHead>
                    <ColHead numeric>{t("reports.leave.approved")}</ColHead>
                    <ColHead numeric>{t("reports.leave.rejected")}</ColHead>
                    <ColHead numeric>{t("reports.leave.cancelled")}</ColHead>
                    <ColHead numeric>{t("reports.leave.daysTaken")}</ColHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.data.items.map((r) => (
                    <TableRow key={`${r.employeeId}:${r.leaveTypeId}`} className="tabular-nums">
                      <TableCell scope="row">
                        <EmployeeCell name={r.employeeName} number={r.employeeNumber} />
                      </TableCell>
                      <TableCell>{r.departmentName || "—"}</TableCell>
                      <TableCell>{r.leaveTypeName}</TableCell>
                      <TableCell className="text-right">{n(r.requests.pending)}</TableCell>
                      <TableCell className="text-right">{n(r.requests.approved)}</TableCell>
                      <TableCell className="text-right">{n(r.requests.rejected)}</TableCell>
                      <TableCell className="text-right">{n(r.requests.cancelled)}</TableCell>
                      <TableCell className="text-right font-medium">{n(r.daysTaken)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow className="font-medium tabular-nums">
                    <TableCell colSpan={3}>
                      {t("reports.leave.total", { count: state.data.totals.rows })}
                    </TableCell>
                    <TableCell className="text-right">
                      {n(state.data.totals.requests.pending)}
                    </TableCell>
                    <TableCell className="text-right">
                      {n(state.data.totals.requests.approved)}
                    </TableCell>
                    <TableCell className="text-right">
                      {n(state.data.totals.requests.rejected)}
                    </TableCell>
                    <TableCell className="text-right">
                      {n(state.data.totals.requests.cancelled)}
                    </TableCell>
                    <TableCell className="text-right">{n(state.data.totals.daysTaken)}</TableCell>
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
