"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  CalendarCheckIcon,
  ClipboardCheckIcon,
  TimerIcon,
  TreePalmIcon,
  UserRoundXIcon,
  UsersIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { DashboardOutput } from "@hr/api/merchant";
import { formatNumber } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { Input } from "@hr/ui/components/input";
import { Label } from "@hr/ui/components/label";
import { PageHeader } from "@hr/ui/components/page-header";
import { Skeleton } from "@hr/ui/components/skeleton";
import { ErrorState, ForbiddenState } from "@hr/ui/components/states";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { useAuth } from "@/components/auth-provider";
import { BarList } from "@/components/reports/bar-list";
import { useFormat, useTenant } from "@/components/tenant-provider";
import { api } from "@/lib/api";

function StatCard({
  title,
  value,
  href,
  icon: Icon,
  hint,
}: {
  title: string;
  value: number | null;
  href: string;
  icon: LucideIcon;
  hint?: string;
}) {
  const { t, locale } = useI18n();
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardDescription>{title}</CardDescription>
          <CardTitle className="text-h1 tabular-nums">
            {value === null ? <Skeleton className="h-9 w-16" /> : formatNumber(value, locale)}
          </CardTitle>
        </div>
        <Icon aria-hidden className="text-text-muted size-5" />
      </CardHeader>
      <CardContent className="text-small flex items-center justify-between gap-2">
        <span className="text-text-muted">{hint}</span>
        <Link
          href={href}
          aria-label={`${t("common.open")}: ${title}`}
          className="text-primary inline-flex min-h-10 shrink-0 items-center gap-1 underline-offset-4 hover:underline"
        >
          {t("common.open")} <ArrowRightIcon aria-hidden className="size-4" />
        </Link>
      </CardContent>
    </Card>
  );
}

/** A dashboard card whose body shows a skeleton while loading and an empty text when no rows. */
function ListCard<T>({
  title,
  items,
  empty,
  children,
}: {
  title: string;
  /** null while loading */
  items: T[] | null;
  empty: string;
  children: (items: T[]) => React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {items === null ? (
          <Skeleton className="h-16 w-full" />
        ) : items.length === 0 ? (
          <p className="text-small text-text-muted">{empty}</p>
        ) : (
          children(items)
        )}
      </CardContent>
    </Card>
  );
}

/** PRD 3.7 dashboard: one call to /reports/dashboard for the chosen day. */
export function DashboardView() {
  const { t, locale } = useI18n();
  const fmt = useFormat();
  const { company } = useTenant();
  const { user, can } = useAuth();
  // Empty = today in the tenant time zone (the server resolves it too).
  const [date, setDate] = React.useState("");
  const day = date || fmt.today();

  const load = React.useCallback(
    (signal: AbortSignal) => api.reports.dashboard(date || undefined, signal),
    [date],
  );
  const { state, reload } = useApiResource(load, t("dashboard.loadFailed"));
  const data: DashboardOutput | null = state.kind === "ok" ? state.data : null;
  const n = (v: number) => formatNumber(v, locale);

  return (
    <>
      <PageHeader
        title={t("dashboard.greeting", { name: user?.fullName ?? "" })}
        description={`${company?.name ?? ""} · ${fmt.date(data?.date ?? day, "long")} · ${fmt.timezone}`}
        actions={
          <div className="flex items-center gap-2">
            <Label htmlFor="dashboard-date">{t("dashboard.date")}</Label>
            <Input
              id="dashboard-date"
              type="date"
              value={day}
              onChange={(e) => setDate(e.target.value)}
              className="w-44"
            />
          </div>
        }
      />
      {state.kind === "forbidden" ? (
        <ForbiddenState message={state.message} />
      ) : state.kind === "error" || state.kind === "notFound" ? (
        <ErrorState message={state.message} onRetry={reload} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              title={user?.role === "manager" ? t("dashboard.team") : t("dashboard.headcount")}
              value={data ? data.headcount.totalActive : null}
              href="/reports/headcount"
              icon={UsersIcon}
              hint={
                data ? t("dashboard.headcountHint", { total: n(data.headcount.total) }) : undefined
              }
            />
            <StatCard
              title={t("dashboard.presentToday")}
              value={data ? data.attendance.present : null}
              href="/attendance/daily"
              icon={CalendarCheckIcon}
              hint={
                data
                  ? t("dashboard.attendanceHint", { scheduled: n(data.attendance.scheduled) })
                  : undefined
              }
            />
            <StatCard
              title={t("dashboard.lateCount")}
              value={data ? data.attendance.late : null}
              href="/attendance/daily"
              icon={TimerIcon}
            />
            <StatCard
              title={t("dashboard.absentToday")}
              value={data ? data.attendance.absent : null}
              href="/attendance/daily"
              icon={UserRoundXIcon}
            />
            <StatCard
              title={t("dashboard.onLeaveToday")}
              value={data ? data.attendance.onLeave : null}
              href="/leave/calendar"
              icon={TreePalmIcon}
            />
            <StatCard
              title={t("dashboard.pendingTotal")}
              value={data ? data.pendingApprovals.total : null}
              href="/approvals"
              icon={ClipboardCheckIcon}
              hint={
                data
                  ? t("dashboard.pendingBreakdown", {
                      events: data.pendingApprovals.attendanceEvents,
                      corrections: data.pendingApprovals.attendanceCorrections,
                      leave: data.pendingApprovals.leave,
                      overtime: data.pendingApprovals.overtime,
                    })
                  : undefined
              }
            />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <ListCard
              title={t("dashboard.lateToday")}
              items={data ? data.late : null}
              empty={t("dashboard.lateNone")}
            >
              {(rows) => (
                <ul className="divide-y">
                  {rows.map((l) => (
                    <li key={l.employeeId} className="flex items-center justify-between gap-2 py-2">
                      <div>
                        <div>{l.employeeName}</div>
                        <div className="text-caption text-text-muted">
                          {t("dashboard.lateAt", {
                            shift: l.shiftName,
                            time: fmt.time(l.clockInAt),
                          })}
                        </div>
                      </div>
                      <span className="text-small text-text-muted tabular-nums">
                        {t("dashboard.lateBy", { minutes: l.minutesLate })}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </ListCard>
            <ListCard
              title={t("dashboard.onLeaveList")}
              items={data ? data.leave.items : null}
              empty={t("dashboard.onLeaveNone")}
            >
              {(rows) => (
                <ul className="divide-y">
                  {rows.map((p) => (
                    <li
                      key={`${p.employeeId}:${p.leaveTypeId}`}
                      className="flex items-center justify-between gap-2 py-2"
                    >
                      <span>{p.employeeName}</span>
                      <span className="text-small text-text-muted">
                        {p.leaveTypeName} · {t("dashboard.leaveUnits", { units: n(p.units) })}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </ListCard>
            <ListCard
              title={t("dashboard.overtimeTop")}
              items={data ? data.overtime.top : null}
              empty={t("dashboard.overtimeTopNone")}
            >
              {(rows) => (
                <>
                  {data ? (
                    <p className="text-small text-text-muted pb-2">
                      {t("dashboard.overtimeSummary", {
                        hours: n(data.overtime.paidHours),
                        requests: n(data.overtime.requests),
                        employees: n(data.overtime.employees),
                      })}
                    </p>
                  ) : null}
                  <ul className="divide-y">
                    {rows.map((o) => (
                      <li
                        key={o.employeeId}
                        className="flex items-center justify-between gap-2 py-2"
                      >
                        <span>{o.employeeName}</span>
                        <span className="text-small text-text-muted tabular-nums">
                          {t("dashboard.overtimeRow", {
                            hours: n(o.paidHours),
                            requests: n(o.requests),
                          })}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </ListCard>
            <ListCard
              title={t("dashboard.byDepartment")}
              items={data ? data.headcount.byDepartment : null}
              empty={t("dashboard.byDepartmentNone")}
            >
              {(rows) => <BarList items={rows} locale={locale} />}
            </ListCard>
          </div>
        </>
      )}
      <Card>
        <CardHeader>
          <CardTitle>{t("dashboard.quickLinks")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {[
            can("report.read") ? { href: "/reports", label: t("dashboard.viewReports") } : null,
            can("employee.write") ? { href: "/employees/new", label: t("employees.new") } : null,
            can("roster.manage") ? { href: "/roster", label: t("nav.roster") } : null,
            can("roster.team") ? { href: "/roster/team", label: t("nav.teamRoster") } : null,
            can("user.manage") ? { href: "/users", label: t("users.invite") } : null,
            can("settings.view") ? { href: "/settings", label: t("nav.settings") } : null,
          ]
            .filter((l): l is { href: string; label: string } => l !== null)
            .map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="text-body hover:bg-muted inline-flex min-h-10 items-center rounded-md border px-3"
              >
                {l.label}
              </Link>
            ))}
        </CardContent>
      </Card>
    </>
  );
}
