"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlarmClockPlusIcon,
  ArrowRightIcon,
  CalendarCheckIcon,
  ClipboardCheckIcon,
  FileClockIcon,
  UsersIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { formatNumber } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { PageHeader } from "@hr/ui/components/page-header";
import { Skeleton } from "@hr/ui/components/skeleton";
import { useAuth } from "@/components/auth-provider";
import { useFormat, useTenant } from "@/components/tenant-provider";
import { api } from "@/lib/api";
import { summarizeDays, type DaySummary } from "@/lib/attendance-summary";

interface Stats {
  employees: number | null;
  pendingEvents: number | null;
  pendingCorrections: number | null;
  pendingOvertime: number | null;
  today: DaySummary | null;
}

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
      <CardContent className="text-small flex items-center justify-between">
        <span className="text-text-muted">{hint}</span>
        <Link
          href={href}
          className="text-primary inline-flex min-h-10 items-center gap-1 underline-offset-4 hover:underline"
        >
          {t("common.open")} <ArrowRightIcon aria-hidden className="size-4" />
        </Link>
      </CardContent>
    </Card>
  );
}

export function DashboardView() {
  const { t } = useI18n();
  const fmt = useFormat();
  const { company } = useTenant();
  const { user, can } = useAuth();
  const [stats, setStats] = React.useState<Stats>({
    employees: null,
    pendingEvents: null,
    pendingCorrections: null,
    pendingOvertime: null,
    today: null,
  });

  React.useEffect(() => {
    const ctrl = new AbortController();
    const today = fmt.today();
    const s = ctrl.signal;
    void Promise.allSettled([
      api.employees.list({ status: "active", page: 1, pageSize: 1 }, s),
      api.attendance.listEvents({ status: "pending", page: 1, pageSize: 1 }, s),
      api.attendance.listCorrections({ status: "pending", page: 1, pageSize: 1 }, s),
      api.attendance.listDays({ date: today }, s),
      api.overtime.inbox({ page: 1, pageSize: 1 }, s),
    ]).then(([emp, ev, co, days, ot]) => {
      if (s.aborted) return;
      setStats({
        employees: emp.status === "fulfilled" ? emp.value.pagination.totalItems : 0,
        pendingEvents: ev.status === "fulfilled" ? ev.value.pagination.totalItems : 0,
        pendingCorrections: co.status === "fulfilled" ? co.value.pagination.totalItems : 0,
        pendingOvertime: ot.status === "fulfilled" ? ot.value.pagination.totalItems : 0,
        today: days.status === "fulfilled" ? summarizeDays(days.value.items) : null,
      });
    });
    return () => ctrl.abort();
  }, [fmt]);

  return (
    <>
      <PageHeader
        title={t("dashboard.greeting", { name: user?.fullName ?? "" })}
        description={`${company?.name ?? ""} · ${fmt.date(fmt.today(), "long")} · ${fmt.timezone}`}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title={user?.role === "manager" ? t("dashboard.team") : t("dashboard.activeEmployees")}
          value={stats.employees}
          href="/employees"
          icon={UsersIcon}
          hint={company ? t("dashboard.cap", { max: company.maxEmployees }) : undefined}
        />
        <StatCard
          title={t("dashboard.pendingApprovals")}
          value={stats.pendingEvents}
          href="/attendance/approvals"
          icon={ClipboardCheckIcon}
        />
        <StatCard
          title={t("dashboard.pendingCorrections")}
          value={stats.pendingCorrections}
          href="/attendance/corrections"
          icon={FileClockIcon}
        />
        <StatCard
          title={t("dashboard.pendingOvertime")}
          value={stats.pendingOvertime}
          href="/overtime/inbox"
          icon={AlarmClockPlusIcon}
        />
        <StatCard
          title={t("dashboard.presentToday")}
          value={stats.today ? stats.today.present : null}
          href="/attendance/daily"
          icon={CalendarCheckIcon}
          hint={
            stats.today
              ? t("dashboard.todayHint", { late: stats.today.late, absent: stats.today.absent })
              : undefined
          }
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{t("dashboard.quickLinks")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {[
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
