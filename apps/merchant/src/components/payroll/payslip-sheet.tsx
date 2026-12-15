"use client";

import * as React from "react";
import { DownloadIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage, saveDownload } from "@hr/api/core";
import type { PayslipLineOutput, PayslipOutput } from "@hr/api/merchant";
import { formatMinutes, formatMonth, formatNumber } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@hr/ui/components/sheet";
import { ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { useAuth } from "@/components/auth-provider";
import { Money } from "@/components/payroll/payroll-parts";
import { api } from "@/lib/api";

function Lines({
  title,
  lines,
  total,
  totalLabel,
}: {
  title: string;
  lines: PayslipLineOutput[];
  total: number;
  totalLabel: string;
}) {
  const { t } = useI18n();
  return (
    <section aria-label={title} className="space-y-2">
      <h3 className="text-body-lg font-medium">{title}</h3>
      {lines.length === 0 ? (
        <p className="text-small text-text-muted">{t("payroll.payslip.noLines")}</p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {lines.map((l) => (
            <li
              key={`${l.code}:${l.source}:${l.name}`}
              className="flex items-center justify-between gap-3 px-3 py-2"
            >
              <span className="min-w-0">
                <span className="block truncate">{l.name}</span>
                <span className="text-caption text-text-muted block">
                  {l.code}
                  {l.taxable ? ` · ${t("payroll.payslip.taxable")}` : ""}
                </span>
              </span>
              <Money value={l.amount} className="shrink-0" />
            </li>
          ))}
        </ul>
      )}
      <p className="flex justify-between px-3 font-medium">
        <span>{totalLabel}</span>
        <Money value={total} />
      </p>
    </section>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-text-muted">{label}</dt>
      <dd className="tabular-nums">{children}</dd>
    </div>
  );
}

/** Lines grouped into earnings and deductions, then the facts the calculation used. */
export function PayslipBody({ slip }: { slip: PayslipOutput }) {
  const { t, locale } = useI18n();
  const earnings = slip.lines.filter((l) => l.kind === "earning");
  const deductions = slip.lines.filter((l) => l.kind === "deduction");
  const employerCosts = slip.employerCosts ?? [];
  const employerTotal = employerCosts.reduce((sum, l) => sum + l.amount, 0);
  return (
    <div className="space-y-6 overflow-y-auto px-4 pb-6">
      <Lines
        title={t("payroll.payslip.earnings")}
        lines={earnings}
        total={slip.gross}
        totalLabel={t("payroll.payslip.totalEarnings")}
      />
      <Lines
        title={t("payroll.payslip.deductions")}
        lines={deductions}
        total={slip.totalDeductions}
        totalLabel={t("payroll.payslip.totalDeductions")}
      />
      <p className="text-body-lg flex items-center justify-between rounded-lg border px-3 py-3 font-semibold">
        <span>{t("payroll.payslip.net")}</span>
        <Money value={slip.net} />
      </p>
      {employerCosts.length > 0 ? (
        <div className="space-y-1">
          <Lines
            title={t("payroll.payslip.employerCosts")}
            lines={employerCosts}
            total={employerTotal}
            totalLabel={t("payroll.payslip.totalEmployerCosts")}
          />
          <p className="text-caption text-text-muted px-3">
            {t("payroll.payslip.employerCostsHint")}
          </p>
        </div>
      ) : null}
      {slip.floored ? (
        <p role="status" className="text-small text-warning">
          {t("payroll.flag.floored")}
        </p>
      ) : null}
      {slip.warnings.length > 0 ? (
        <div className="space-y-1">
          <h3 className="text-body-lg font-medium">{t("payroll.payslip.warnings")}</h3>
          <ul className="text-small list-disc space-y-1 pl-5">
            {slip.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <section aria-label={t("payroll.payslip.facts")} className="space-y-2">
        <h3 className="text-body-lg font-medium">{t("payroll.payslip.facts")}</h3>
        <dl className="text-small space-y-1">
          <Fact label={t("payroll.payslip.baseSalary")}>
            <Money value={slip.baseSalary} />
          </Fact>
          <Fact label={t("payroll.payslip.employedDays")}>
            {t("payroll.payslip.employedDaysValue", {
              employed: formatNumber(slip.employedDays, locale),
              total: formatNumber(slip.periodDays, locale),
            })}
          </Fact>
          <Fact label={t("payroll.payslip.workingDayBasis")}>
            {t("payroll.payslip.workingDays", {
              count: formatNumber(slip.workingDayBasis, locale),
            })}
          </Fact>
          <Fact label={t("payroll.payslip.overtime")}>
            {formatMinutes(slip.overtimeMinutes)} · <Money value={slip.overtimePay} />
          </Fact>
          <Fact label={t("payroll.payslip.unpaidLeave")}>
            {formatNumber(slip.unpaidLeaveDays, locale)}
          </Fact>
          <Fact label={t("payroll.payslip.absent")}>{formatNumber(slip.absentDays, locale)}</Fact>
        </dl>
      </section>
    </div>
  );
}

function PayslipLoader({ runId, payslipId }: { runId: string; payslipId: string }) {
  const { t } = useI18n();
  const load = React.useCallback(
    (signal: AbortSignal) => api.payroll.getPayslip(runId, payslipId, signal),
    [runId, payslipId],
  );
  const { state, reload } = useApiResource(load, t("payroll.payslip.loadFailed"));
  if (state.kind === "loading") return <LoadingState className="px-4" rows={8} />;
  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;
  if (state.kind !== "ok")
    return <ErrorState message={state.message} onRetry={reload} className="mx-4" />;
  return <PayslipBody slip={state.data} />;
}

interface PayslipPdfButtonProps {
  runId: string;
  payslip: { id: string; employeeNumber: string; period: string };
}

/** Downloads the payslip as a PDF (payroll.read). */
export function PayslipPdfButton({ runId, payslip }: PayslipPdfButtonProps) {
  const { t } = useI18n();
  const { can } = useAuth();
  const [busy, setBusy] = React.useState(false);
  if (!can("payroll.read")) return null;

  async function download() {
    setBusy(true);
    try {
      saveDownload(
        await api.payroll.downloadPayslipPdf(runId, payslip.id),
        `payslip-${payslip.employeeNumber}-${payslip.period}.pdf`,
      );
    } catch (err) {
      toast.error(errorMessage(err, t("payroll.payslip.downloadFailed")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant="outline" size="sm" disabled={busy} onClick={() => void download()}>
      {busy ? <Loader2Icon aria-hidden className="animate-spin" /> : <DownloadIcon aria-hidden />}
      {t("payroll.payslip.downloadPdf")}
    </Button>
  );
}

interface PayslipSheetProps {
  runId: string;
  /** The row that was opened (its summary names the sheet while the lines load). */
  payslip: { id: string; employeeName: string; employeeNumber: string; period: string } | null;
  onClose: () => void;
}

/** Side sheet with one payslip: grouped lines, net pay and the calculation facts. */
export function PayslipSheet({ runId, payslip, onClose }: PayslipSheetProps) {
  const { t, locale } = useI18n();
  return (
    <Sheet open={payslip !== null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="data-[side=right]:sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>
            {payslip
              ? t("payroll.payslip.title", { period: formatMonth(payslip.period, locale) })
              : null}
          </SheetTitle>
          <SheetDescription>
            {payslip
              ? t("payroll.payslip.description", {
                  name: payslip.employeeName,
                  number: payslip.employeeNumber,
                })
              : null}
          </SheetDescription>
          {payslip ? (
            <div className="pt-2">
              <PayslipPdfButton runId={runId} payslip={payslip} />
            </div>
          ) : null}
        </SheetHeader>
        {payslip ? <PayslipLoader runId={runId} payslipId={payslip.id} /> : null}
      </SheetContent>
    </Sheet>
  );
}
