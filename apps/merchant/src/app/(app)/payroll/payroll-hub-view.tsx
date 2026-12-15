"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRightIcon,
  CoinsIcon,
  LandmarkIcon,
  PlusIcon,
  SlidersHorizontalIcon,
  WalletIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { RUN_STATUSES, type RunOutput, type RunStatus } from "@hr/api/merchant";
import { formatMonth, formatNumber } from "@hr/core/format";
import { useI18n, type MessageKey } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { Label } from "@hr/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { PageHeader } from "@hr/ui/components/page-header";
import { PaginationBar } from "@hr/ui/components/pagination-bar";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { useApiList } from "@hr/ui/hooks/use-api";
import { useAuth } from "@/components/auth-provider";
import { CreateRunDialog } from "@/components/payroll/create-run-dialog";
import { ColHead, Money, RunStatusBadge } from "@/components/payroll/payroll-parts";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";
import { filterYears, RUN_STATUS_LABEL } from "@/lib/payroll";
import type { Permission } from "@/lib/permissions";

const PAGE_SIZE = 20;

interface HubCard {
  href: string;
  title: MessageKey;
  description: MessageKey;
  icon: LucideIcon;
  permission: Permission;
}

const CARDS: HubCard[] = [
  {
    href: "/payroll/salaries",
    title: "nav.payrollSalaries",
    description: "payroll.hub.salaries",
    icon: WalletIcon,
    permission: "payroll.read",
  },
  {
    href: "/payroll/components",
    title: "nav.payrollComponents",
    description: "payroll.hub.components",
    icon: CoinsIcon,
    permission: "payroll.read",
  },
  {
    href: "/payroll/settings",
    title: "nav.payrollSettings",
    description: "payroll.hub.settings",
    icon: SlidersHorizontalIcon,
    permission: "payroll.read",
  },
  {
    href: "/payroll/statutory",
    title: "nav.payrollStatutory",
    description: "payroll.hub.statutory",
    icon: LandmarkIcon,
    permission: "payroll.read",
  },
];

/** Entry page of payroll: the setup cards and the list of pay runs. */
export function PayrollHubView() {
  const { t, locale } = useI18n();
  const { can } = useAuth();
  const router = useRouter();
  const fmt = useFormat();
  const today = fmt.today();
  const [status, setStatus] = React.useState<RunStatus | "">("");
  const [year, setYear] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [creating, setCreating] = React.useState(false);

  const load = React.useCallback(
    (signal: AbortSignal) =>
      api.payroll.listRuns(
        {
          status: status || undefined,
          year: year ? Number(year) : undefined,
          page,
          pageSize: PAGE_SIZE,
        },
        signal,
      ),
    [status, year, page],
  );
  const { state, reload } = useApiList(load, t("payroll.runs.loadFailed"));

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  const filtered = status !== "" || year !== "";

  return (
    <>
      <PageHeader
        title={t("payroll.title")}
        description={t("payroll.description")}
        actions={
          can("payroll.manage") ? (
            <Button onClick={() => setCreating(true)}>
              <PlusIcon aria-hidden /> {t("payroll.runs.new")}
            </Button>
          ) : null
        }
      />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {CARDS.filter((c) => can(c.permission)).map(({ href, title, description, icon: Icon }) => (
          <li key={href}>
            <Card className="h-full">
              <CardHeader className="gap-3">
                <Icon aria-hidden className="text-text-muted size-6" />
                <CardTitle>{t(title)}</CardTitle>
                <CardDescription>{t(description)}</CardDescription>
                <Link
                  href={href}
                  aria-label={`${t("payroll.open")}: ${t(title)}`}
                  className="text-primary inline-flex min-h-10 items-center gap-1 underline-offset-4 hover:underline"
                >
                  {t("payroll.open")} <ArrowRightIcon aria-hidden className="size-4" />
                </Link>
              </CardHeader>
            </Card>
          </li>
        ))}
      </ul>

      <Card>
        <CardHeader>
          <CardTitle>{t("payroll.runs.title")}</CardTitle>
          <CardDescription>{t("payroll.runs.description")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            aria-label={t("payroll.runs.filters")}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={(e) => e.preventDefault()}
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="runs-status">{t("payroll.runs.status")}</Label>
              <NativeSelect
                id="runs-status"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value as RunStatus | "");
                  setPage(1);
                }}
              >
                <NativeSelectOption value="">{t("common.allStatuses")}</NativeSelectOption>
                {RUN_STATUSES.map((s) => (
                  <NativeSelectOption key={s} value={s}>
                    {t(RUN_STATUS_LABEL[s])}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="runs-year">{t("payroll.runs.year")}</Label>
              <NativeSelect
                id="runs-year"
                value={year}
                onChange={(e) => {
                  setYear(e.target.value);
                  setPage(1);
                }}
              >
                <NativeSelectOption value="">{t("payroll.runs.allYears")}</NativeSelectOption>
                {filterYears(today).map((y) => (
                  <NativeSelectOption key={y} value={String(y)}>
                    {y}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
          </form>

          {state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.items.length === 0 ? (
            <EmptyState
              message={t(filtered ? "payroll.runs.emptyFiltered" : "payroll.runs.empty")}
            />
          ) : (
            <>
              <RunsTable runs={state.items} locale={locale} />
              <PaginationBar
                page={state.pagination.page}
                totalPages={state.pagination.totalPages}
                totalItems={state.pagination.totalItems}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>

      <CreateRunDialog
        open={creating}
        onOpenChange={setCreating}
        today={today}
        onCreated={(run) => router.push(`/payroll/runs/${encodeURIComponent(run.id)}`)}
      />
    </>
  );
}

function RunsTable({ runs, locale }: { runs: RunOutput[]; locale: "en" | "id" }) {
  const { t } = useI18n();
  return (
    <Table>
      <TableCaption className="sr-only">{t("payroll.runs.caption")}</TableCaption>
      <TableHeader>
        <TableRow>
          <ColHead>{t("payroll.col.period")}</ColHead>
          <ColHead>{t("common.status")}</ColHead>
          <ColHead numeric>{t("payroll.col.employees")}</ColHead>
          <ColHead numeric>{t("payroll.col.gross")}</ColHead>
          <ColHead numeric>{t("payroll.col.deductions")}</ColHead>
          <ColHead numeric>{t("payroll.col.net")}</ColHead>
          <ColHead numeric>{t("payroll.col.warnings")}</ColHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {runs.map((r) => (
          <TableRow key={r.id}>
            <TableCell scope="row">
              <Link
                href={`/payroll/runs/${encodeURIComponent(r.id)}`}
                aria-label={t("payroll.runs.view", { period: formatMonth(r.period, locale) })}
                className="text-primary font-medium underline-offset-4 hover:underline"
              >
                {formatMonth(r.period, locale)}
              </Link>
            </TableCell>
            <TableCell>
              <RunStatusBadge status={r.status} />
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {formatNumber(r.employeeCount, locale)}
            </TableCell>
            <TableCell className="text-right">
              <Money value={r.grossTotal} />
            </TableCell>
            <TableCell className="text-right">
              <Money value={r.deductionTotal} />
            </TableCell>
            <TableCell className="text-right">
              <Money value={r.netTotal} className="font-medium" />
            </TableCell>
            <TableCell className="text-right">
              {r.warningCount > 0 ? (
                <Badge variant="warning">{formatNumber(r.warningCount, locale)}</Badge>
              ) : (
                <span className="text-text-muted">0</span>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
