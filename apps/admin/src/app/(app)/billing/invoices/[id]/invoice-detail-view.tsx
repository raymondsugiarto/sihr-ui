"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import type { InvoiceOutput, PaymentOutput } from "@hr/api/core";
import { formatCivilDate } from "@hr/core/format";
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
import { useAuth } from "@/components/auth-provider";
import { InvoiceActions } from "@/components/billing/invoice-actions";
import { ReasonDialog } from "@/components/billing/reason-dialog";
import { api } from "@/lib/api";
import { canReversePayment } from "@/lib/billing";
import { formatInstant } from "@/lib/format";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4">
      <dt className="text-small text-text-muted">{label}</dt>
      <dd className="text-body sm:text-right">{children || "—"}</dd>
    </div>
  );
}

export function InvoiceDetailView() {
  const { t, locale } = useI18n();
  const { can } = useAuth();
  const { id } = useParams<{ id: string }>();
  const period = useInvoicePeriod();
  const load = React.useCallback(
    (signal: AbortSignal) => api.billing.invoices.get(id, signal),
    [id],
  );
  const { state, reload, setState } = useApiResource(load, t("billing.invoiceLoadFailed"));
  const [reversing, setReversing] = React.useState<PaymentOutput | null>(null);

  if (state.kind === "loading") return <LoadingState rows={8} />;
  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;
  if (state.kind === "notFound") return <EmptyState title={t("billing.invoiceNotFound")} />;
  if (state.kind === "error") return <ErrorState message={state.message} onRetry={reload} />;
  const inv: InvoiceOutput = state.data;
  const setInvoice = (out: InvoiceOutput) => setState({ kind: "ok", data: out });

  async function reverse(reason: string) {
    if (!reversing) return;
    const out = await api.billing.invoices.reversePayment(reversing.id, reason);
    toast.success(t("admin.billing.detail.reversed"));
    setInvoice(out);
  }

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-mono">{inv.number || t("billing.draftTitle")}</span>
            <InvoiceStatusBadge status={inv.status} overdue={inv.overdue} />
          </span>
        }
        description={`${inv.companyName} (${inv.companyCode})`}
        actions={
          <>
            <Button
              nativeButton={false}
              variant="outline"
              render={<Link href="/billing/invoices" />}
            >
              {t("admin.billing.detail.back")}
            </Button>
            <InvoiceActions invoice={inv} onChanged={setInvoice} />
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("billing.company")}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-3">
              <Row label={t("billing.company")}>
                <Link
                  href={`/tenants/${inv.tenantId}`}
                  className="text-primary underline-offset-4 hover:underline"
                >
                  {inv.companyName}
                </Link>
              </Row>
              <Row label={t("admin.tenants.code")}>{inv.companyCode}</Row>
              <Row label={t("admin.tenants.contact")}>{inv.companyAddress}</Row>
              <Row label={t("admin.billing.detail.source")}>{inv.source}</Row>
            </dl>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t("billing.period")}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-3">
              <Row label={t("billing.period")}>{period(inv)}</Row>
              <Row label={t("billing.issueDate")}>{formatCivilDate(inv.issueDate, locale)}</Row>
              <Row label={t("billing.dueDate")}>{formatCivilDate(inv.dueDate, locale)}</Row>
              {inv.status === "void" ? (
                <Row label={t("billing.status.void")}>
                  {t("billing.voidedInfo", {
                    date: formatInstant(inv.voidedAt, locale),
                    reason: inv.voidReason,
                  })}
                </Row>
              ) : null}
            </dl>
          </CardContent>
        </Card>
      </div>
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
            <PaymentsTable
              payments={inv.payments}
              staff
              formatInstant={(v) => formatInstant(v, locale)}
              renderAction={
                can("billing.reversePayment")
                  ? (p) =>
                      canReversePayment(inv, p, can) ? (
                        <Button size="sm" variant="outline" onClick={() => setReversing(p)}>
                          {t("admin.billing.detail.reverse")}
                        </Button>
                      ) : null
                  : undefined
              }
            />
          )}
        </CardContent>
      </Card>
      <ReasonDialog
        open={reversing !== null}
        onOpenChange={(o) => !o && setReversing(null)}
        title={t("admin.billing.detail.reverseTitle")}
        description={t("admin.billing.detail.reverseBody")}
        confirmLabel={t("admin.billing.detail.reverseConfirm")}
        onSubmit={reverse}
      />
    </>
  );
}
