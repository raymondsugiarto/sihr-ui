"use client";

import * as React from "react";
import type { ExportFormat } from "@hr/api/core";
import type { HeadcountMovementOutput, ReportCountOutput } from "@hr/api/merchant";
import { isCivilDate } from "@hr/core/dates";
import { formatNumber } from "@hr/core/format";
import { useI18n, type MessageKey } from "@hr/core/i18n";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { Input } from "@hr/ui/components/input";
import { PageHeader } from "@hr/ui/components/page-header";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { ExportButtons } from "@/components/export-buttons";
import { EmployeeCell } from "@/components/leave/leave-parts";
import { BarList } from "@/components/reports/bar-list";
import { ColHead, Field, useReportExport } from "@/components/reports/report-parts";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";

const BREAKDOWNS: ReadonlyArray<{
  key: "byDepartment" | "byPosition" | "byWorkLocation" | "byEmploymentType" | "byStatus";
  title: MessageKey;
}> = [
  { key: "byDepartment", title: "reports.headcount.byDepartment" },
  { key: "byPosition", title: "reports.headcount.byPosition" },
  { key: "byWorkLocation", title: "reports.headcount.byWorkLocation" },
  { key: "byEmploymentType", title: "reports.headcount.byEmploymentType" },
  { key: "byStatus", title: "reports.headcount.byStatus" },
];

function Breakdown({ title, items }: { title: string; items: ReportCountOutput[] }) {
  const { t, locale } = useI18n();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-small text-text-muted">{t("reports.headcount.breakdownEmpty")}</p>
        ) : (
          <BarList items={items} locale={locale} />
        )}
      </CardContent>
    </Card>
  );
}

function Movement({
  title,
  empty,
  data,
}: {
  title: string;
  empty: string;
  data: HeadcountMovementOutput;
}) {
  const { t } = useI18n();
  const fmt = useFormat();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{data.count}</CardDescription>
      </CardHeader>
      <CardContent>
        {data.items.length === 0 ? (
          <p className="text-small text-text-muted">{empty}</p>
        ) : (
          <Table>
            <TableCaption className="sr-only">{title}</TableCaption>
            <TableHeader>
              <TableRow>
                <ColHead>{t("reports.col.employee")}</ColHead>
                <ColHead>{t("reports.col.department")}</ColHead>
                <ColHead>{t("reports.headcount.date")}</ColHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((m) => (
                <TableRow key={`${m.employeeId}:${m.date}`}>
                  <TableCell scope="row">
                    <EmployeeCell name={m.employeeName} number={m.employeeNumber} />
                  </TableCell>
                  <TableCell>{m.departmentName || "—"}</TableCell>
                  <TableCell className="tabular-nums">{fmt.date(m.date)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

/** PRD 3.7 headcount as of a date: breakdowns plus joiners and leavers, with export. */
export function HeadcountReportView() {
  const { t, locale } = useI18n();
  const fmt = useFormat();
  const exportReport = useReportExport("headcount");
  const [asOf, setAsOf] = React.useState(() => fmt.today());
  const valid = isCivilDate(asOf);

  const load = React.useCallback(
    (signal: AbortSignal) =>
      valid ? api.reports.headcount({ asOf }, signal) : new Promise<never>(() => undefined),
    [valid, asOf],
  );
  const { state, reload } = useApiResource(load, t("reports.loadFailed"));

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  const exportAs = (format: ExportFormat) =>
    exportReport(format, () => api.reports.exportHeadcount({ asOf }, format));

  return (
    <>
      <PageHeader
        title={t("nav.reportHeadcount")}
        description={t("reports.hub.headcount")}
        actions={<ExportButtons onExport={exportAs} disabled={!valid} />}
      />
      <Card>
        <CardContent>
          <form
            aria-label={t("reports.filters")}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={(e) => e.preventDefault()}
          >
            <Field id="hc-asof" label={t("reports.headcount.asOf")}>
              <Input
                id="hc-asof"
                type="date"
                value={asOf}
                onChange={(e) => setAsOf(e.target.value)}
              />
            </Field>
          </form>
        </CardContent>
      </Card>
      {!valid ? (
        <p role="alert" className="text-small text-danger">
          {t("reports.range.required")}
        </p>
      ) : state.kind === "loading" ? (
        <LoadingState />
      ) : state.kind === "error" || state.kind === "notFound" ? (
        <ErrorState message={state.message} onRetry={reload} />
      ) : state.data.total === 0 &&
        state.data.joiners.count === 0 &&
        state.data.leavers.count === 0 ? (
        <EmptyState message={t("reports.empty")} />
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardDescription>
                {t("reports.headcount.total", { date: fmt.date(state.data.asOf, "long") })}
              </CardDescription>
              <CardTitle className="text-h1 tabular-nums">
                {formatNumber(state.data.total, locale)}
              </CardTitle>
            </CardHeader>
          </Card>
          <div className="grid gap-4 lg:grid-cols-2">
            {BREAKDOWNS.map(({ key, title }) => (
              <Breakdown key={key} title={t(title)} items={state.data[key]} />
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Movement
              title={t("reports.headcount.joiners", {
                from: fmt.date(state.data.joiners.from),
                to: fmt.date(state.data.joiners.to),
              })}
              empty={t("reports.headcount.joinersEmpty")}
              data={state.data.joiners}
            />
            <Movement
              title={t("reports.headcount.leavers", {
                from: fmt.date(state.data.leavers.from),
                to: fmt.date(state.data.leavers.to),
              })}
              empty={t("reports.headcount.leaversEmpty")}
              data={state.data.leavers}
            />
          </div>
        </>
      )}
    </>
  );
}
