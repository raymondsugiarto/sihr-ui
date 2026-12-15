"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import type { RunOutput } from "@hr/api/merchant";
import { formatMonth, formatNumber } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { PageHeader } from "@hr/ui/components/page-header";
import { ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { useAuth } from "@/components/auth-provider";
import { BankFileCard } from "@/components/payroll/bank-file-card";
import { Money, RunStatusBadge, RunStepper, Stat } from "@/components/payroll/payroll-parts";
import { RunActions } from "@/components/payroll/run-actions";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";
import {
  approveBlocked,
  isBlockingWarning,
  isStatutoryWarning,
  warningTextKey,
} from "@/lib/statutory";
import { RunPayslips } from "./run-payslips";

function WarningAction({ w }: { w: RunOutput["warnings"][number] }) {
  const { t } = useI18n();
  const { can } = useAuth();
  if (isBlockingWarning(w.code))
    return (
      <Button
        nativeButton={false}
        variant="outline"
        size="sm"
        render={<Link href="/payroll/statutory" />}
      >
        {t("payroll.warning.openStatutory")}
      </Button>
    );
  if (isStatutoryWarning(w.code))
    return w.employeeId ? (
      <Button
        nativeButton={false}
        variant="outline"
        size="sm"
        render={<Link href={`/payroll/salaries/${encodeURIComponent(w.employeeId)}`} />}
        aria-label={t("payroll.warning.openEmployee", { name: w.employeeName })}
      >
        {t("payroll.warning.openProfile")}
      </Button>
    ) : null;
  if (!can("payroll.manage")) return null;
  return (
    <Button
      nativeButton={false}
      variant="outline"
      size="sm"
      render={<Link href={`/payroll/salaries/${encodeURIComponent(w.employeeId)}`} />}
      aria-label={t("payroll.warnings.setSalaryFor", { name: w.employeeName })}
    >
      {t("payroll.warnings.setSalary")}
    </Button>
  );
}

function Warnings({ run }: { run: RunOutput }) {
  const { t } = useI18n();
  if (run.warnings.length === 0) return null;
  const blocked = approveBlocked(run);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("payroll.warnings.title", { count: run.warningCount })}</CardTitle>
        <CardDescription>{t("payroll.warnings.description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {blocked ? (
          <p role="alert" className="border-danger text-danger rounded-lg border p-3 font-medium">
            {t("payroll.warning.approveBlocked")}
          </p>
        ) : null}
        <ul className="divide-y">
          {run.warnings.map((w, i) => {
            const key = warningTextKey(w.code);
            return (
              <li
                key={`${i}:${w.employeeId}:${w.code}`}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <span className="min-w-0">
                  {w.employeeName ? (
                    <>
                      <span className="font-medium">{w.employeeName}</span>{" "}
                      <span className="text-caption text-text-muted">{w.employeeNumber}</span>{" "}
                    </>
                  ) : null}
                  {isBlockingWarning(w.code) ? (
                    <Badge variant="destructive">{t("payroll.warning.blocking")}</Badge>
                  ) : null}
                  <span className={key ? "block font-medium" : "text-small text-text-muted block"}>
                    {key ? t(key) : w.message}
                  </span>
                  {key && w.message ? (
                    <span className="text-small text-text-muted block">{w.message}</span>
                  ) : null}
                </span>
                <WarningAction w={w} />
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

function Timeline({ run }: { run: RunOutput }) {
  const { t } = useI18n();
  const fmt = useFormat();
  const entries: string[] = [];
  if (run.calculatedAt)
    entries.push(t("payroll.run.calculatedAt", { date: fmt.dateTime(run.calculatedAt) }));
  if (run.approvedAt)
    entries.push(t("payroll.run.approvedAt", { date: fmt.dateTime(run.approvedAt) }));
  if (run.lockedAt) entries.push(t("payroll.run.lockedAt", { date: fmt.dateTime(run.lockedAt) }));
  if (run.voidedAt) entries.push(t("payroll.run.voidedAt", { date: fmt.dateTime(run.voidedAt) }));
  return (
    <div className="text-small text-text-muted space-y-1">
      {entries.length > 0 ? <p>{entries.join(" · ")}</p> : null}
      {run.status === "voided" && run.voidReason ? (
        <p>{t("payroll.run.voidReason", { reason: run.voidReason })}</p>
      ) : null}
      {run.status === "locked" ? <p>{t("payroll.run.finalNote")}</p> : null}
      {run.status === "voided" ? <p>{t("payroll.run.voidedNote")}</p> : null}
    </div>
  );
}

/** One pay run: totals, progress, the actions its status allows, warnings and payslips. */
export function RunDetailView() {
  const { t, locale } = useI18n();
  const { id } = useParams<{ id: string }>();
  const load = React.useCallback((signal: AbortSignal) => api.payroll.getRun(id, signal), [id]);
  const { state, reload, setState } = useApiResource(load, t("payroll.run.loadFailed"));

  const back = (
    <Button nativeButton={false} variant="ghost" size="sm" render={<Link href="/payroll" />}>
      <ArrowLeftIcon aria-hidden /> {t("payroll.run.back")}
    </Button>
  );

  if (state.kind === "loading")
    return (
      <>
        {back}
        <LoadingState rows={6} />
      </>
    );
  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;
  if (state.kind === "notFound" || state.kind === "error")
    return (
      <>
        {back}
        <ErrorState
          message={state.kind === "notFound" ? t("payroll.run.notFound") : state.message}
          onRetry={state.kind === "error" ? reload : undefined}
        />
      </>
    );

  const run = state.data;
  return (
    <>
      <div>{back}</div>
      <PageHeader
        title={t("payroll.run.title", { period: formatMonth(run.period, locale) })}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <RunStatusBadge status={run.status} />
            {run.statutoryApplied ? (
              <Badge variant="info">{t("payroll.run.statutoryApplied")}</Badge>
            ) : null}
            {t("payroll.run.description")}
          </span>
        }
        actions={<RunActions run={run} onChanged={(r) => setState({ kind: "ok", data: r })} />}
      />
      <RunStepper status={run.status} />
      <Timeline run={run} />
      <section
        aria-label={t("payroll.run.statsLabel")}
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6"
      >
        <Stat label={t("payroll.col.employees")}>{formatNumber(run.employeeCount, locale)}</Stat>
        <Stat label={t("payroll.col.gross")}>
          <Money value={run.grossTotal} />
        </Stat>
        <Stat label={t("payroll.col.deductions")}>
          <Money value={run.deductionTotal} />
        </Stat>
        <Stat label={t("payroll.col.net")}>
          <Money value={run.netTotal} />
        </Stat>
        {run.statutoryApplied || run.employerCostTotal > 0 ? (
          <Stat label={t("payroll.col.employerCost")}>
            <Money value={run.employerCostTotal} />
          </Stat>
        ) : null}
        <Stat label={t("payroll.col.warnings")}>{formatNumber(run.warningCount, locale)}</Stat>
      </section>
      <Warnings run={run} />
      <BankFileCard run={run} />
      <RunPayslips
        runId={run.id}
        version={`${run.status}:${run.calculatedAt ?? ""}:${run.updatedAt}`}
      />
    </>
  );
}
