"use client";

import Link from "next/link";
import {
  ArrowRightIcon,
  FileSpreadsheetIcon,
  ScaleIcon,
  SigmaIcon,
  UserRoundCheckIcon,
  UsersRoundIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useI18n, type MessageKey } from "@hr/core/i18n";
import { Card, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { PageHeader } from "@hr/ui/components/page-header";

interface HubCard {
  href: string;
  title: MessageKey;
  description: MessageKey;
  icon: LucideIcon;
}

const CARDS: HubCard[] = [
  {
    href: "/reports/attendance",
    title: "nav.reportAttendance",
    description: "reports.hub.attendance",
    icon: UserRoundCheckIcon,
  },
  {
    href: "/reports/leave",
    title: "nav.reportLeave",
    description: "reports.hub.leave",
    icon: FileSpreadsheetIcon,
  },
  {
    href: "/reports/headcount",
    title: "nav.reportHeadcount",
    description: "reports.hub.headcount",
    icon: UsersRoundIcon,
  },
  {
    href: "/leave/balances",
    title: "nav.leaveBalances",
    description: "reports.hub.balances",
    icon: ScaleIcon,
  },
  {
    href: "/overtime/summary",
    title: "nav.overtimeSummary",
    description: "reports.hub.overtime",
    icon: SigmaIcon,
  },
];

/** Entry page of PRD 3.7 reports: one card per report. */
export function ReportsHubView() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader title={t("reports.title")} description={t("reports.description")} />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {CARDS.map(({ href, title, description, icon: Icon }) => (
          <li key={href}>
            <Card className="h-full">
              <CardHeader className="gap-3">
                <Icon aria-hidden className="text-text-muted size-6" />
                <CardTitle>{t(title)}</CardTitle>
                <CardDescription>{t(description)}</CardDescription>
                <Link
                  href={href}
                  aria-label={`${t("reports.open")}: ${t(title)}`}
                  className="text-primary inline-flex min-h-10 items-center gap-1 underline-offset-4 hover:underline"
                >
                  {t("reports.open")} <ArrowRightIcon aria-hidden className="size-4" />
                </Link>
              </CardHeader>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
