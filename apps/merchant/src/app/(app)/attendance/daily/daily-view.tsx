"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage, saveDownload } from "@hr/api/core";
import { DAY_STATUSES, type DayStatus, type EventOutput } from "@hr/api/merchant";
import { addDays, isCivilDate } from "@hr/core/dates";
import { formatMinutes } from "@hr/core/format";
import { useT } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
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
import { DayStatusBadge } from "@/components/status-badges";
import { useFormat } from "@/components/tenant-provider";
import { useMasterData } from "@/hooks/use-master-data";
import { api } from "@/lib/api";
import { summarizeDays } from "@/lib/attendance-summary";

function ClockCell({ ev, time }: { ev: EventOutput | null; time: (v: string) => string }) {
  const t = useT();
  if (!ev) return <span className="text-text-muted">—</span>;
  return (
    <Link
      href={`/attendance/events/${ev.id}`}
      className="text-primary inline-flex items-center gap-1 tabular-nums underline-offset-4 hover:underline"
    >
      {time(ev.occurredAt)}
      {ev.status !== "approved" ? (
        <Badge variant={ev.status === "pending" ? "warning" : "destructive"}>
          {t(`eventStatus.${ev.status}`)}
        </Badge>
      ) : null}
      {!ev.inRange ? <Badge variant="outline">{t("attendance.outOfRange")}</Badge> : null}
    </Link>
  );
}

/** FR-3.9 daily attendance list (HR web) with filters and CSV export. */
export function DailyView() {
  const t = useT();
  const fmt = useFormat();
  const { departments } = useMasterData();
  const [date, setDate] = React.useState("");
  const [departmentId, setDepartmentId] = React.useState("");
  const [status, setStatus] = React.useState<DayStatus | "">("");
  const [exporting, setExporting] = React.useState(false);

  // "Today" is the tenant's today, not the browser's.
  React.useEffect(() => {
    setDate((d) => d || fmt.today());
  }, [fmt]);

  const valid = isCivilDate(date);
  const load = React.useCallback(
    (signal: AbortSignal) =>
      valid
        ? api.attendance.listDays(
            { date, departmentId: departmentId || undefined, status: status || undefined },
            signal,
          )
        : new Promise<never>(() => undefined),
    [valid, date, departmentId, status],
  );
  const { state, reload } = useApiList(load, t("daily.loadFailed"));

  async function exportCsv() {
    setExporting(true);
    try {
      saveDownload(
        await api.attendance.exportDays({
          date,
          departmentId: departmentId || undefined,
          status: status || undefined,
        }),
        `attendance-${date}.csv`,
      );
    } catch (err) {
      toast.error(errorMessage(err, t("daily.exportFailed")));
    } finally {
      setExporting(false);
    }
  }

  const summary = state.kind === "ok" ? summarizeDays(state.items) : null;

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={t("nav.attendanceDaily")}
        description={t("daily.description", { zone: fmt.timezone })}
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
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            <div className="flex flex-col gap-2">
              <Label htmlFor="daily-date">{t("common.date")}</Label>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={t("common.previousDay")}
                  onClick={() => valid && setDate(addDays(date, -1))}
                >
                  <ChevronLeftIcon aria-hidden />
                </Button>
                <Input
                  id="daily-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-44"
                />
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={t("common.nextDay")}
                  onClick={() => valid && setDate(addDays(date, 1))}
                >
                  <ChevronRightIcon aria-hidden />
                </Button>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="daily-dept">{t("employees.department")}</Label>
              <NativeSelect
                id="daily-dept"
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
            <div className="flex flex-col gap-2">
              <Label htmlFor="daily-status">{t("common.status")}</Label>
              <NativeSelect
                id="daily-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as DayStatus | "")}
              >
                <NativeSelectOption value="">{t("common.allStatuses")}</NativeSelectOption>
                {DAY_STATUSES.map((s) => (
                  <NativeSelectOption key={s} value={s}>
                    {t(`dayStatus.${s}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
          </div>

          {summary ? (
            <div className="text-small flex flex-wrap gap-2">
              <Badge variant="success">{t("daily.present", { count: summary.present })}</Badge>
              <Badge variant="warning">{t("daily.late", { count: summary.late })}</Badge>
              <Badge variant="destructive">{t("daily.absent", { count: summary.absent })}</Badge>
              <Badge variant="info">{t("daily.pending", { count: summary.pending })}</Badge>
            </div>
          ) : null}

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
                  <TableHead>{t("daily.shift")}</TableHead>
                  <TableHead>{t("eventType.clock_in")}</TableHead>
                  <TableHead>{t("eventType.clock_out")}</TableHead>
                  <TableHead>{t("daily.worked")}</TableHead>
                  <TableHead>{t("daily.lateEarly")}</TableHead>
                  <TableHead>{t("common.status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {state.items.map((d) => (
                  <TableRow key={`${d.employeeId}-${d.date}`}>
                    <TableCell>
                      <div className="font-medium">{d.employeeName}</div>
                      <div className="text-caption text-text-muted font-mono">
                        {d.employeeNumber}
                      </div>
                    </TableCell>
                    <TableCell>
                      {d.shiftName ? (
                        <>
                          <div>{d.shiftName}</div>
                          <div className="text-caption text-text-muted tabular-nums">
                            {fmt.time(d.scheduledStart)}–{fmt.time(d.scheduledEnd)}
                          </div>
                        </>
                      ) : (
                        (d.holidayName ?? "—")
                      )}
                    </TableCell>
                    <TableCell>
                      <ClockCell ev={d.clockIn} time={fmt.time} />
                    </TableCell>
                    <TableCell>
                      <ClockCell ev={d.clockOut} time={fmt.time} />
                      {d.missingClockOut ? (
                        <div className="text-caption text-danger">{t("daily.missingClockOut")}</div>
                      ) : null}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {d.workedMinutes ? formatMinutes(d.workedMinutes) : "—"}
                    </TableCell>
                    <TableCell className="text-small">
                      {d.isLate ? (
                        <div className="text-danger">
                          {t("daily.lateBy", { time: formatMinutes(d.lateMinutes) })}
                        </div>
                      ) : null}
                      {d.isEarlyLeave ? (
                        <div className="text-danger">
                          {t("daily.earlyBy", { time: formatMinutes(d.earlyLeaveMinutes) })}
                        </div>
                      ) : null}
                      {!d.isLate && !d.isEarlyLeave ? "—" : null}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        <DayStatusBadge status={d.status} />
                        {d.offDayWork ? (
                          <Badge variant="info">{t("daily.offDayWork")}</Badge>
                        ) : null}
                      </div>
                    </TableCell>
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
