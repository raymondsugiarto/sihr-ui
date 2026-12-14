"use client";

import * as React from "react";
import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage, saveDownload } from "@hr/api/core";
import { addMonths } from "@hr/core/dates";
import { formatMonth } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent } from "@hr/ui/components/card";
import { Input } from "@hr/ui/components/input";
import { Label } from "@hr/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { PageHeader } from "@hr/ui/components/page-header";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { loadAllPages, useApiResource } from "@hr/ui/hooks/use-api";
import { EmployeeCell } from "@/components/leave/leave-parts";
import { useFormat } from "@/components/tenant-provider";
import { useMasterData } from "@/hooks/use-master-data";
import { api } from "@/lib/api";
import { formatHm, MONTH_RE, summaryTotals } from "@/lib/overtime";

/** FR-6.4 approved overtime per employee and month (payroll input), with CSV export. */
export function OvertimeSummaryView() {
  const { t, locale } = useI18n();
  const fmt = useFormat();
  const { departments } = useMasterData();
  const [month, setMonth] = React.useState("");
  const [departmentId, setDepartmentId] = React.useState("");
  const [exporting, setExporting] = React.useState(false);

  React.useEffect(() => {
    setMonth((m) => m || fmt.today().slice(0, 7));
  }, [fmt]);

  const valid = MONTH_RE.test(month);
  // The endpoint is paginated (max 100); read every page so the totals row covers all employees.
  const load = React.useCallback(
    (signal: AbortSignal) =>
      valid
        ? loadAllPages((page) =>
            api.overtime.summary(
              { month, departmentId: departmentId || undefined, page, pageSize: 100 },
              signal,
            ),
          )
        : new Promise<never>(() => undefined),
    [valid, month, departmentId],
  );
  const { state, reload } = useApiResource(load, t("overtime.summary.loadFailed"));

  async function exportCsv() {
    setExporting(true);
    try {
      saveDownload(
        await api.overtime.exportSummary({ month, departmentId: departmentId || undefined }),
        `overtime-${month}.csv`,
      );
    } catch (err) {
      toast.error(errorMessage(err, t("overtime.summary.exportFailed")));
    } finally {
      setExporting(false);
    }
  }

  const shift = (n: number) => valid && setMonth(addMonths(`${month}-01`, n).slice(0, 7));

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  const totals = state.kind === "ok" ? summaryTotals(state.data) : null;

  return (
    <>
      <PageHeader
        title={t("nav.overtimeSummary")}
        description={valid ? formatMonth(month, locale) : t("overtime.summary.description")}
        actions={
          <Button variant="outline" onClick={exportCsv} disabled={!valid || exporting}>
            {exporting ? (
              <Loader2Icon aria-hidden className="animate-spin" />
            ) : (
              <DownloadIcon aria-hidden />
            )}
            {t("common.exportCsv")}
          </Button>
        }
      />
      <Card>
        <CardContent className="space-y-4">
          <p className="text-small text-text-muted">{t("overtime.summary.description")}</p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex flex-col gap-2">
              <Label htmlFor="ot-month">{t("monthly.month")}</Label>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={t("common.previousMonth")}
                  onClick={() => shift(-1)}
                >
                  <ChevronLeftIcon aria-hidden />
                </Button>
                <Input
                  id="ot-month"
                  type="month"
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="w-44"
                />
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={t("common.nextMonth")}
                  onClick={() => shift(1)}
                >
                  <ChevronRightIcon aria-hidden />
                </Button>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="ot-dept">{t("employees.department")}</Label>
              <NativeSelect
                id="ot-dept"
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
              >
                <NativeSelectOption value="">{t("employees.allDepartments")}</NativeSelectOption>
                {departments.map((d) => (
                  <NativeSelectOption key={d.id} value={d.id}>
                    {d.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
          </div>
          {state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" || state.kind === "notFound" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.data.length === 0 ? (
            <EmptyState message={t("overtime.summary.empty")} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("overtime.employee")}</TableHead>
                  <TableHead>{t("employees.department")}</TableHead>
                  <TableHead className="text-right">{t("overtime.summary.requests")}</TableHead>
                  <TableHead className="text-right">{t("overtime.summary.requested")}</TableHead>
                  <TableHead className="text-right">{t("overtime.summary.paid")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {state.data.map((r) => (
                  <TableRow key={r.employeeId} className="tabular-nums">
                    <TableCell>
                      <EmployeeCell name={r.employeeName} number={r.employeeNumber} />
                    </TableCell>
                    <TableCell>{r.departmentName || "—"}</TableCell>
                    <TableCell className="text-right">{r.requestCount}</TableCell>
                    <TableCell className="text-right">{formatHm(r.computedMinutes)}</TableCell>
                    <TableCell className="text-right font-medium">
                      {formatHm(r.paidMinutes)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              {totals ? (
                <TableFooter>
                  <TableRow className="font-medium tabular-nums">
                    <TableCell colSpan={2}>
                      {t("overtime.summary.total", { count: totals.employees })}
                    </TableCell>
                    <TableCell className="text-right">{totals.requestCount}</TableCell>
                    <TableCell className="text-right">{formatHm(totals.computedMinutes)}</TableCell>
                    <TableCell className="text-right">{formatHm(totals.paidMinutes)}</TableCell>
                  </TableRow>
                </TableFooter>
              ) : null}
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}
