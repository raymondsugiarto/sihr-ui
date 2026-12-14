"use client";

import * as React from "react";
import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage, saveDownload } from "@hr/api/core";
import { addMonths } from "@hr/core/dates";
import { formatMinutes, formatMonth } from "@hr/core/format";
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
  TableHead,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { useApiList } from "@hr/ui/hooks/use-api";
import { useFormat } from "@/components/tenant-provider";
import { useMasterData } from "@/hooks/use-master-data";
import { api } from "@/lib/api";

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

/** FR-3.9 monthly totals per employee, with CSV export. */
export function MonthlyView() {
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
  const load = React.useCallback(
    (signal: AbortSignal) =>
      valid
        ? api.attendance.listMonthly({ month, departmentId: departmentId || undefined }, signal)
        : new Promise<never>(() => undefined),
    [valid, month, departmentId],
  );
  const { state, reload } = useApiList(load, t("monthly.loadFailed"));

  async function exportCsv() {
    setExporting(true);
    try {
      saveDownload(
        await api.attendance.exportDays({
          view: "monthly",
          month,
          departmentId: departmentId || undefined,
        }),
        `attendance-${month}.csv`,
      );
    } catch (err) {
      toast.error(errorMessage(err, t("daily.exportFailed")));
    } finally {
      setExporting(false);
    }
  }

  const shift = (n: number) => valid && setMonth(addMonths(`${month}-01`, n).slice(0, 7));

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={t("nav.attendanceMonthly")}
        description={valid ? formatMonth(month, locale) : t("monthly.description")}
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
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex flex-col gap-2">
              <Label htmlFor="month">{t("monthly.month")}</Label>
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
                  id="month"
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
              <Label htmlFor="monthly-dept">{t("employees.department")}</Label>
              <NativeSelect
                id="monthly-dept"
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
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.items.length === 0 ? (
            <EmptyState message={t("daily.empty")} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("attendance.employee")}</TableHead>
                  <TableHead className="text-right">{t("monthly.scheduled")}</TableHead>
                  <TableHead className="text-right">{t("monthly.present")}</TableHead>
                  <TableHead className="text-right">{t("monthly.late")}</TableHead>
                  <TableHead className="text-right">{t("monthly.early")}</TableHead>
                  <TableHead className="text-right">{t("monthly.absent")}</TableHead>
                  <TableHead className="text-right">{t("monthly.pending")}</TableHead>
                  <TableHead className="text-right">{t("monthly.leave")}</TableHead>
                  <TableHead className="text-right">{t("monthly.missingOut")}</TableHead>
                  <TableHead className="text-right">{t("daily.worked")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {state.items.map((m) => (
                  <TableRow key={m.employeeId} className="tabular-nums">
                    <TableCell>
                      <div className="font-medium">{m.employeeName}</div>
                      <div className="text-caption text-text-muted font-mono">
                        {m.employeeNumber}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">{m.scheduledDays}</TableCell>
                    <TableCell className="text-right">{m.presentDays}</TableCell>
                    <TableCell className="text-right">
                      {m.lateDays}
                      {m.lateMinutes ? (
                        <span className="text-caption text-text-muted">
                          {" "}
                          ({formatMinutes(m.lateMinutes)})
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-right">
                      {m.earlyLeaveDays}
                      {m.earlyLeaveMinutes ? (
                        <span className="text-caption text-text-muted">
                          {" "}
                          ({formatMinutes(m.earlyLeaveMinutes)})
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-right">{m.absentDays}</TableCell>
                    <TableCell className="text-right">{m.pendingDays}</TableCell>
                    <TableCell className="text-right">{m.leaveDays}</TableCell>
                    <TableCell className="text-right">{m.missingClockOuts}</TableCell>
                    <TableCell className="text-right">{formatMinutes(m.workedMinutes)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}
