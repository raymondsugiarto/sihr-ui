"use client";

import * as React from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { formatCivilDate, formatMonth } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent } from "@hr/ui/components/card";
import { PageHeader } from "@hr/ui/components/page-header";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { Tabs, TabsList, TabsTrigger } from "@hr/ui/components/tabs";
import { useAuth } from "@/components/auth-provider";
import { RosterGrid } from "@/components/roster/roster-grid";
import { useFormat, useTenant } from "@/components/tenant-provider";
import { useRoster } from "@/hooks/use-roster";
import {
  holidayMap,
  indexAssignments,
  rosterRange,
  shiftAnchor,
  type RosterView as View,
} from "@/lib/roster";

/** FR-4.5: managers see the published roster of their direct reports (HR: everyone). */
export function TeamRosterView() {
  const { t, locale } = useI18n();
  const fmt = useFormat();
  const { settings } = useTenant();
  const { user } = useAuth();
  const [view, setView] = React.useState<View>("week");
  const [anchor, setAnchor] = React.useState("");

  React.useEffect(() => {
    setAnchor((a) => a || fmt.today());
  }, [fmt]);

  const range = React.useMemo(() => (anchor ? rosterRange(anchor, view) : null), [anchor, view]);
  const { state, reload } = useRoster({
    startDate: range?.startDate ?? "",
    endDate: range?.endDate ?? "",
    mode: "team",
  });
  const assignments = React.useMemo(
    () => (state.kind === "ok" ? indexAssignments(state.roster.items) : new Map()),
    [state],
  );
  const holidays = React.useMemo(
    () => (state.kind === "ok" ? holidayMap(state.roster.holidays) : new Map<string, string>()),
    [state],
  );

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  // Managers' employee list is already limited to direct reports by the backend.
  const employees =
    state.kind === "ok"
      ? state.employees.filter((e) => user?.role !== "manager" || e.id !== user.employeeId)
      : [];

  return (
    <>
      <PageHeader
        title={t("nav.teamRoster")}
        description={
          user?.role === "manager" ? t("team.descriptionManager") : t("team.description")
        }
      />
      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
              <h2 className="text-h3 px-2 font-semibold tabular-nums">
                {range
                  ? view === "week"
                    ? `${formatCivilDate(range.startDate, locale, "dayMonth")} – ${formatCivilDate(range.endDate, locale)}`
                    : formatMonth(range.startDate, locale)
                  : ""}
              </h2>
            </div>
            <Tabs value={view} onValueChange={(v) => setView(v as View)}>
              <TabsList>
                <TabsTrigger value="week">{t("roster.week")}</TabsTrigger>
                <TabsTrigger value="month">{t("roster.month")}</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          {state.kind === "loading" || !range ? (
            <LoadingState rows={6} />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : employees.length === 0 ? (
            <EmptyState message={t("team.empty")} />
          ) : (
            <RosterGrid
              employees={employees}
              days={range.days}
              assignments={assignments}
              holidays={holidays}
              today={fmt.today()}
              workingDays={settings?.workingDays}
              compact={view === "month"}
              hideStatus
            />
          )}
        </CardContent>
      </Card>
    </>
  );
}
