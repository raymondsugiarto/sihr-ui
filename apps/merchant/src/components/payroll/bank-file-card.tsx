"use client";

import * as React from "react";
import Link from "next/link";
import { DownloadIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage, saveDownload } from "@hr/api/core";
import type { BankFileMissingReason, RunOutput } from "@hr/api/merchant";
import { formatNumber } from "@hr/core/format";
import { useI18n, type MessageKey } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { useAuth } from "@/components/auth-provider";
import { Money } from "@/components/payroll/payroll-parts";
import { api } from "@/lib/api";
import { canShowBankFile } from "@/lib/payroll";

const REASON_LABEL: Record<BankFileMissingReason, MessageKey> = {
  no_bank_account: "payroll.bankFile.reason.no_bank_account",
  zero_net: "payroll.bankFile.reason.zero_net",
};

function Summary({ run }: { run: Pick<RunOutput, "id" | "period"> }) {
  const { t, locale } = useI18n();
  const [busy, setBusy] = React.useState(false);
  const load = React.useCallback(
    (signal: AbortSignal) => api.payroll.getBankFileSummary(run.id, signal),
    [run.id],
  );
  const { state, reload } = useApiResource(load, t("payroll.bankFile.loadFailed"));

  async function download() {
    setBusy(true);
    try {
      saveDownload(await api.payroll.downloadBankFile(run.id), `bank-transfer-${run.period}.csv`);
    } catch (err) {
      toast.error(errorMessage(err, t("payroll.bankFile.downloadFailed")));
    } finally {
      setBusy(false);
    }
  }

  if (state.kind === "loading") return <LoadingState rows={3} />;
  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;
  if (state.kind !== "ok")
    return (
      <ErrorState message={state.message} onRetry={state.kind === "error" ? reload : undefined} />
    );

  const s = state.data;
  return (
    <div className="space-y-4">
      <dl className="grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-small text-text-muted">{t("payroll.bankFile.included")}</dt>
          <dd className="text-h3 tabular-nums">{formatNumber(s.includedCount, locale)}</dd>
        </div>
        <div>
          <dt className="text-small text-text-muted">{t("payroll.bankFile.total")}</dt>
          <dd className="text-h3 tabular-nums">
            <Money value={s.total} />
          </dd>
        </div>
      </dl>
      {s.missing.length === 0 ? (
        <p className="text-small text-text-muted">{t("payroll.bankFile.allIncluded")}</p>
      ) : (
        <section aria-label={t("payroll.bankFile.excludedCaption")} className="space-y-2">
          <h3 className="text-body-lg font-medium">
            {t("payroll.bankFile.excluded", { count: formatNumber(s.missing.length, locale) })}
          </h3>
          <ul className="divide-y rounded-lg border">
            {s.missing.map((m) => (
              <li
                key={`${m.employeeId}:${m.reason}`}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
              >
                <span className="min-w-0">
                  <span className="font-medium">{m.employeeName}</span>{" "}
                  <span className="text-caption text-text-muted">{m.employeeNumber}</span>
                  <span className="text-small text-text-muted block">
                    {t(REASON_LABEL[m.reason])}
                  </span>
                </span>
                {m.reason === "no_bank_account" ? (
                  <Button
                    nativeButton={false}
                    variant="outline"
                    size="sm"
                    render={<Link href={`/payroll/salaries/${encodeURIComponent(m.employeeId)}`} />}
                    aria-label={t("payroll.bankFile.setBankFor", { name: m.employeeName })}
                  >
                    {t("payroll.bankFile.setBank")}
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      )}
      <Button disabled={busy || s.includedCount === 0} onClick={() => void download()}>
        {busy ? <Loader2Icon aria-hidden className="animate-spin" /> : <DownloadIcon aria-hidden />}
        {t("payroll.bankFile.download")}
      </Button>
    </div>
  );
}

/**
 * Bank transfer file of an approved or locked run: who is paid, how much, who is left out, and
 * the CSV. Hidden unless the user can approve (the backend serves it to tenant_admin only).
 */
export function BankFileCard({ run }: { run: RunOutput }) {
  const { t } = useI18n();
  const { can } = useAuth();
  if (!canShowBankFile(run.status, can)) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("payroll.bankFile.title")}</CardTitle>
        <CardDescription>{t("payroll.bankFile.description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <Summary run={run} />
      </CardContent>
    </Card>
  );
}
