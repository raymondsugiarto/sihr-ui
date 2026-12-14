"use client";

import * as React from "react";
import {
  CalendarPlusIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  RepeatIcon,
  SendIcon,
} from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import type { ChangeOutput, WarningOutput } from "@hr/api/merchant";
import { formatCivilDate, formatMonth } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent } from "@hr/ui/components/card";
import { Checkbox } from "@hr/ui/components/checkbox";
import { ConfirmDialog } from "@hr/ui/components/confirm-dialog";
import { Label } from "@hr/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { PageHeader } from "@hr/ui/components/page-header";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { Tabs, TabsList, TabsTrigger } from "@hr/ui/components/tabs";
import { RosterGrid } from "@/components/roster/roster-grid";
import { WarningsPanel } from "@/components/roster/warnings-panel";
import { useFormat, useTenant } from "@/components/tenant-provider";
import { useMasterData } from "@/hooks/use-master-data";
import { useRoster } from "@/hooks/use-roster";
import { api } from "@/lib/api";
import {
  cellKey,
  countDrafts,
  holidayMap,
  indexAssignments,
  indexWarnings,
  mergeWarnings,
  previousWeekStart,
  rosterRange,
  shiftAnchor,
  type RosterView as View,
} from "@/lib/roster";
import { ApplyTemplateDialog } from "./apply-template-dialog";
import { AssignCellDialog, type CellTarget } from "./assign-cell-dialog";
import { BulkAssignDialog } from "./bulk-assign-dialog";

/** FR-4.2–4.6 roster planner (HR / tenant admin). */
export function RosterPlannerView() {
  const { t, locale } = useI18n();
  const fmt = useFormat();
  const { settings } = useTenant();
  const { departments, shifts } = useMasterData();
  const [view, setView] = React.useState<View>("week");
  const [anchor, setAnchor] = React.useState("");
  const [departmentId, setDepartmentId] = React.useState("");
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [warnings, setWarnings] = React.useState<WarningOutput[]>([]);
  const [cell, setCell] = React.useState<CellTarget | null>(null);
  const [bulkOpen, setBulkOpen] = React.useState(false);
  const [templateOpen, setTemplateOpen] = React.useState(false);
  const [publishOpen, setPublishOpen] = React.useState(false);
  const [copyOpen, setCopyOpen] = React.useState(false);
  const [copyOverwrite, setCopyOverwrite] = React.useState(false);

  React.useEffect(() => {
    setAnchor((a) => a || fmt.today());
  }, [fmt]);

  const range = React.useMemo(() => (anchor ? rosterRange(anchor, view) : null), [anchor, view]);
  const { state, reload } = useRoster({
    startDate: range?.startDate ?? "",
    endDate: range?.endDate ?? "",
    departmentId,
    mode: "manage",
  });
  const ready = range !== null && state.kind === "ok";

  const assignmentIndex = React.useMemo(
    () => (state.kind === "ok" ? indexAssignments(state.roster.items) : new Map()),
    [state],
  );
  const holidays = React.useMemo(
    () => (state.kind === "ok" ? holidayMap(state.roster.holidays) : new Map<string, string>()),
    [state],
  );
  const warningIndex = React.useMemo(() => indexWarnings(warnings), [warnings]);
  const employees = state.kind === "ok" ? state.employees : [];
  const nameOf = (id: string) => employees.find((e) => e.id === id)?.fullName ?? id.slice(0, 8);
  const targetIds = selected.size > 0 ? [...selected] : employees.map((e) => e.id);
  const drafts = state.kind === "ok" ? countDrafts(state.roster.items) : 0;

  function applyResult(res: ChangeOutput, touched: Array<{ employeeId: string; date: string }>) {
    setWarnings((prev) => mergeWarnings(prev, [...touched, ...res.items], res.warnings));
    reload();
  }

  async function copyPreviousWeek() {
    if (!range) return;
    try {
      const res = await api.roster.copyWeek({
        sourceWeekStart: previousWeekStart(range.startDate),
        targetWeekStart: range.startDate,
        employeeIds: selected.size > 0 ? [...selected] : undefined,
        overwrite: copyOverwrite,
      });
      toast.success(
        t("roster.bulkDone", { created: res.created, updated: res.updated, skipped: res.skipped }),
      );
      applyResult(res, []);
    } catch (err) {
      toast.error(errorMessage(err, t("roster.saveFailed")));
      throw err;
    }
  }

  async function publish() {
    if (!range) return;
    try {
      const res = await api.roster.publish({
        startDate: range.startDate,
        endDate: range.endDate,
        employeeIds: selected.size > 0 ? [...selected] : undefined,
      });
      toast.success(
        t("roster.published", { count: res.published, notified: res.employeesNotified }),
      );
      reload();
    } catch (err) {
      toast.error(errorMessage(err, t("roster.publishFailed")));
      throw err;
    }
  }

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  const title =
    range && view === "week"
      ? `${formatCivilDate(range.startDate, locale, "dayMonth")} – ${formatCivilDate(range.endDate, locale)}`
      : range
        ? formatMonth(range.startDate, locale)
        : "";

  return (
    <>
      <PageHeader
        title={t("nav.roster")}
        description={t("roster.description", { zone: fmt.timezone })}
        actions={
          <>
            {view === "week" ? (
              <Button variant="outline" onClick={() => setCopyOpen(true)} disabled={!ready}>
                <CopyIcon aria-hidden /> {t("roster.copyPreviousWeek")}
              </Button>
            ) : null}
            <Button
              variant="outline"
              onClick={() => setTemplateOpen(true)}
              disabled={!ready || employees.length === 0}
            >
              <RepeatIcon aria-hidden /> {t("roster.applyTemplate")}
            </Button>
            <Button
              variant="outline"
              onClick={() => setBulkOpen(true)}
              disabled={!ready || employees.length === 0}
            >
              <CalendarPlusIcon aria-hidden /> {t("roster.bulkAssign")}
            </Button>
            <Button onClick={() => setPublishOpen(true)} disabled={!ready || drafts === 0}>
              <SendIcon aria-hidden /> {t("roster.publish")}
              {drafts > 0 ? (
                <span className="bg-primary-foreground/20 text-caption rounded-full px-1.5">
                  {drafts}
                </span>
              ) : null}
            </Button>
          </>
        }
      />

      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                aria-label={t("common.previous")}
                onClick={() => setAnchor(shiftAnchor(anchor, view, -1))}
                disabled={!anchor}
              >
                <ChevronLeftIcon aria-hidden />
              </Button>
              <Button variant="outline" onClick={() => setAnchor(fmt.today())}>
                {t("common.today")}
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label={t("common.next")}
                onClick={() => setAnchor(shiftAnchor(anchor, view, 1))}
                disabled={!anchor}
              >
                <ChevronRightIcon aria-hidden />
              </Button>
              <h2 className="text-h3 px-2 font-semibold tabular-nums">{title}</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Label htmlFor="roster-dept" className="sr-only">
                {t("employees.department")}
              </Label>
              <NativeSelect
                id="roster-dept"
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
              <Tabs value={view} onValueChange={(v) => setView(v as View)}>
                <TabsList>
                  <TabsTrigger value="week">{t("roster.week")}</TabsTrigger>
                  <TabsTrigger value="month">{t("roster.month")}</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </div>

          <p className="text-caption text-text-muted">
            {selected.size > 0
              ? t("roster.selectedCount", { count: selected.size })
              : t("roster.selectHint")}
          </p>

          <WarningsPanel
            warnings={warnings}
            employeeName={nameOf}
            onDismiss={() => setWarnings([])}
          />

          {state.kind === "loading" || !range ? (
            <LoadingState rows={6} />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : employees.length === 0 ? (
            <EmptyState message={t("roster.noEmployees")} />
          ) : (
            <RosterGrid
              employees={employees}
              days={range.days}
              assignments={assignmentIndex}
              holidays={holidays}
              warnings={warningIndex}
              today={fmt.today()}
              workingDays={settings?.workingDays}
              compact={view === "month"}
              selected={selected}
              onToggleSelected={toggle}
              onToggleAll={() =>
                setSelected((prev) =>
                  prev.size === employees.length ? new Set() : new Set(employees.map((e) => e.id)),
                )
              }
              onCellClick={(employeeId, date) =>
                setCell({
                  employeeId,
                  employeeName: nameOf(employeeId),
                  date,
                  holidayName: holidays.get(date),
                  current: assignmentIndex.get(cellKey(employeeId, date)) ?? null,
                })
              }
            />
          )}
        </CardContent>
      </Card>

      <AssignCellDialog
        target={cell}
        shifts={shifts}
        onOpenChange={(o) => !o && setCell(null)}
        onChanged={(res, target) => {
          if (res) applyResult(res, [target]);
          else {
            setWarnings((prev) => mergeWarnings(prev, [target], []));
            reload();
          }
        }}
      />
      {range ? (
        <>
          <BulkAssignDialog
            open={bulkOpen}
            onOpenChange={setBulkOpen}
            employeeIds={targetIds}
            defaultRange={range}
            shifts={shifts}
            onDone={(res) => applyResult(res, [])}
          />
          <ApplyTemplateDialog
            open={templateOpen}
            onOpenChange={setTemplateOpen}
            employeeIds={targetIds}
            defaultRange={range}
            shifts={shifts}
            onDone={(res) => applyResult(res, [])}
          />
          <ConfirmDialog
            open={publishOpen}
            onOpenChange={setPublishOpen}
            title={t("roster.publishTitle")}
            description={t(
              selected.size > 0 ? "roster.publishBodySelected" : "roster.publishBody",
              {
                count: drafts,
                selected: selected.size,
                from: formatCivilDate(range.startDate, locale),
                to: formatCivilDate(range.endDate, locale),
              },
            )}
            confirmLabel={t("roster.publish")}
            onConfirm={publish}
          />
          <ConfirmDialog
            open={copyOpen}
            onOpenChange={setCopyOpen}
            title={t("roster.copyTitle")}
            description={t("roster.copyBody", {
              from: formatCivilDate(previousWeekStart(range.startDate), locale),
              to: formatCivilDate(range.startDate, locale),
            })}
            confirmLabel={t("roster.copy")}
            onConfirm={copyPreviousWeek}
          >
            <Label className="flex min-h-10 items-center gap-2">
              <Checkbox
                checked={copyOverwrite}
                onCheckedChange={(c) => setCopyOverwrite(c === true)}
              />
              {t("roster.overwrite")}
            </Label>
          </ConfirmDialog>
        </>
      ) : null}
    </>
  );
}
