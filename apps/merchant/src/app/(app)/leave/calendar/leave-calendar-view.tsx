"use client";

import * as React from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import type { LeaveCalendarEntryOutput } from "@hr/api/merchant";
import { addMonths } from "@hr/core/dates";
import { formatMonth } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent } from "@hr/ui/components/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@hr/ui/components/dialog";
import { Input } from "@hr/ui/components/input";
import { Label } from "@hr/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { PageHeader } from "@hr/ui/components/page-header";
import { ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { LeaveCalendarGrid, LeaveChip } from "@/components/leave/leave-calendar-grid";
import { LeaveRequestDialog } from "@/components/leave/leave-request-dialog";
import { useFormat } from "@/components/tenant-provider";
import { useLeaveTypes } from "@/hooks/use-leave-types";
import { useMasterData } from "@/hooks/use-master-data";
import { api } from "@/lib/api";
import { calendarRange, indexCalendar, leaveTone, monthWeeks } from "@/lib/leave";
import { cn } from "@hr/ui/lib/utils";

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
type StatusFilter = "" | "pending" | "approved";

/** FR-5.7 leave calendar: approved and pending leave per day, scoped by the backend by role. */
export function LeaveCalendarView() {
  const { t, locale } = useI18n();
  const fmt = useFormat();
  const { departments } = useMasterData();
  const { types } = useLeaveTypes();
  const [month, setMonth] = React.useState("");
  const [departmentId, setDepartmentId] = React.useState("");
  const [leaveTypeId, setLeaveTypeId] = React.useState("");
  const [status, setStatus] = React.useState<StatusFilter>("");
  const [dayOpen, setDayOpen] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | null>(null);

  React.useEffect(() => {
    setMonth((m) => m || fmt.today().slice(0, 7));
  }, [fmt]);

  const valid = MONTH_RE.test(month);
  const anchor = valid ? `${month}-01` : null;
  const weeks = React.useMemo(() => (anchor ? monthWeeks(anchor) : []), [anchor]);

  const load = React.useCallback(
    (signal: AbortSignal) => {
      if (!anchor) return new Promise<never>(() => undefined);
      return api.leave.calendar(
        {
          ...calendarRange(anchor),
          departmentId: departmentId || undefined,
          leaveTypeId: leaveTypeId || undefined,
          status: status || undefined,
        },
        signal,
      );
    },
    [anchor, departmentId, leaveTypeId, status],
  );
  const { state, reload } = useApiResource(load, t("leave.calendar.loadFailed"));
  const entries = React.useMemo(
    () =>
      state.kind === "ok"
        ? indexCalendar(state.data.days)
        : new Map<string, LeaveCalendarEntryOutput[]>(),
    [state],
  );
  const hasLeave =
    anchor !== null &&
    [...entries.entries()].some(([d, list]) => d.startsWith(month) && list.length > 0);

  const shift = (n: number) => anchor && setMonth(addMonths(anchor, n).slice(0, 7));
  const dayEntries = dayOpen ? (entries.get(dayOpen) ?? []) : [];

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={t("nav.leaveCalendar")}
        description={valid ? formatMonth(month, locale) : t("leave.calendar.description")}
      />
      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            <div className="flex flex-col gap-2">
              <Label htmlFor="lc-month">{t("monthly.month")}</Label>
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
                  id="lc-month"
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
              <Label htmlFor="lc-dept">{t("employees.department")}</Label>
              <NativeSelect
                id="lc-dept"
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
              <Label htmlFor="lc-type">{t("leave.type")}</Label>
              <NativeSelect
                id="lc-type"
                value={leaveTypeId}
                onChange={(e) => setLeaveTypeId(e.target.value)}
              >
                <NativeSelectOption value="">{t("leave.allTypes")}</NativeSelectOption>
                {types.map((lt) => (
                  <NativeSelectOption key={lt.id} value={lt.id}>
                    {lt.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="lc-status">{t("common.status")}</Label>
              <NativeSelect
                id="lc-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as StatusFilter)}
              >
                <NativeSelectOption value="">{t("leave.calendar.statusAll")}</NativeSelectOption>
                <NativeSelectOption value="approved">
                  {t("leave.calendar.statusApproved")}
                </NativeSelectOption>
                <NativeSelectOption value="pending">
                  {t("leave.calendar.statusPending")}
                </NativeSelectOption>
              </NativeSelect>
            </div>
          </div>

          {types.length > 0 ? (
            <ul className="flex flex-wrap gap-2" aria-label={t("leave.calendar.legend")}>
              {types.map((lt) => (
                <li
                  key={lt.id}
                  className={cn("text-caption rounded border px-2 py-0.5", leaveTone(lt.code))}
                >
                  <span className="font-medium">{lt.code}</span> {lt.name}
                </li>
              ))}
            </ul>
          ) : null}

          {state.kind === "loading" || !valid ? (
            <LoadingState rows={6} />
          ) : state.kind === "error" || state.kind === "notFound" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : (
            <>
              <LeaveCalendarGrid
                weeks={weeks}
                entries={entries}
                today={fmt.today()}
                onOpenRequest={setRequestId}
                onOpenDay={setDayOpen}
              />
              {!hasLeave ? (
                <p className="text-small text-text-muted">{t("leave.calendar.empty")}</p>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={dayOpen !== null} onOpenChange={(o) => !o && setDayOpen(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("leave.calendar.dayTitle", { date: dayOpen ? fmt.date(dayOpen, "long") : "" })}
            </DialogTitle>
            <DialogDescription>{t("leave.calendar.open")}</DialogDescription>
          </DialogHeader>
          <ul className="flex flex-col gap-1">
            {dayEntries.map((e) => (
              <li key={`${e.requestId}-${e.employeeId}`}>
                <LeaveChip
                  entry={e}
                  onClick={() => {
                    setDayOpen(null);
                    setRequestId(e.requestId);
                  }}
                />
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
      <LeaveRequestDialog
        requestId={requestId}
        onClose={() => setRequestId(null)}
        onChanged={reload}
      />
    </>
  );
}
