"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { DownloadIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage, saveDownload } from "@hr/api/core";
import { useI18n } from "@hr/core/i18n";
import {
  InvoiceLinesTable,
  InvoiceStatusBadge,
  InvoiceTotals,
  PaymentsTable,
  useInvoicePeriod,
} from "@hr/ui/components/billing/invoice-parts";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@hr/ui/components/card";
import { PageHeader } from "@hr/ui/components/page-header";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { PayInvoiceCard, payableOnline } from "@/components/billing/pay-invoice-card";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4">
      <dt className="text-small text-text-muted">{label}</dt>
      <dd className="text-body sm:text-right">{children || "—"}</dd>
    </div>
  );
}

/** One of the company's invoices (issued, paid, void or expired). Drafts never reach this page. */
export function MyInvoiceView() {
  const { t } = useI18n();
  const f = useFormat();
  const period = useInvoicePeriod();
  const { id } = useParams<{ id: string }>();
  const load = React.useCallback(
    (signal: AbortSignal) => api.billing.invoices.get(id, signal),
    [id],
  );
  const { state, reload } = useApiResource(load, t("billing.invoiceLoadFailed"));
  const [busy, setBusy] = React.useState(false);

  if (state.kind === "loading") return <LoadingState rows={8} />;
  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;
  if (state.kind === "notFound") return <EmptyState title={t("billing.invoiceNotFound")} />;
  if (state.kind === "error") return <ErrorState message={state.message} onRetry={reload} />;
  const inv = state.data;

  async function downloadPdf() {
    setBusy(true);
    try {
      saveDownload(await api.billing.invoices.pdf(inv.id), `${inv.number || "invoice"}.pdf`);
    } catch (err) {
      toast.error(errorMessage(err, t("billing.pdfFailed")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-mono">{t("billing.invoiceTitle", { number: inv.number })}</span>
            <InvoiceStatusBadge status={inv.status} overdue={inv.overdue} />
          </span>
        }
        description={period(inv)}
        actions={
          <>
            <Button nativeButton={false} variant="outline" render={<Link href="/billing" />}>
              {t("billing.my.back")}
            </Button>
            <Button onClick={() => void downloadPdf()} disabled={busy}>
              {busy ? (
                <Loader2Icon aria-hidden className="animate-spin" />
              ) : (
                <DownloadIcon aria-hidden />
              )}
              {t("billing.downloadPdf")}
            </Button>
          </>
        }
      />
      {payableOnline(inv) ? <PayInvoiceCard invoice={inv} /> : null}
      <Card>
        <CardContent className="pt-4">
          <dl className="grid gap-3 sm:grid-cols-2 sm:gap-x-8">
            <Row label={t("billing.my.billedTo")}>{inv.companyName}</Row>
            <Row label={t("billing.period")}>{period(inv)}</Row>
            <Row label={t("billing.issueDate")}>{f.date(inv.issueDate)}</Row>
            <Row label={t("billing.dueDate")}>{f.date(inv.dueDate)}</Row>
            {inv.status === "void" ? (
              <Row label={t("billing.status.void")}>
                {t("billing.voidedInfo", {
                  date: f.dateTime(inv.voidedAt),
                  reason: inv.voidReason,
                })}
              </Row>
            ) : null}
          </dl>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("billing.lines")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <InvoiceLinesTable lines={inv.lines} />
          <InvoiceTotals invoice={inv} />
          {inv.notes ? (
            <p className="text-small text-text-muted whitespace-pre-line">
              <span className="font-medium">{t("billing.notes")}: </span>
              {inv.notes}
            </p>
          ) : null}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("billing.payments")}</CardTitle>
        </CardHeader>
        <CardContent>
          {inv.payments.length === 0 ? (
            <EmptyState message={t("billing.noPayments")} />
          ) : (
            <PaymentsTable payments={inv.payments} formatInstant={f.dateTime} />
          )}
        </CardContent>
      </Card>
    </>
  );
}
