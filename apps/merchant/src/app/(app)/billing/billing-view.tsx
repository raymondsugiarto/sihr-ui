"use client";

import * as React from "react";
import Link from "next/link";
import { MY_INVOICE_STATUSES, type MyInvoiceStatus } from "@hr/api/merchant";
import { useI18n } from "@hr/core/i18n";
import {
  InvoiceStatusBadge,
  Money,
  useInvoicePeriod,
} from "@hr/ui/components/billing/invoice-parts";
import { Card, CardContent, CardHeader, CardTitle } from "@hr/ui/components/card";
import { Label } from "@hr/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { PageHeader } from "@hr/ui/components/page-header";
import { PaginationBar } from "@hr/ui/components/pagination-bar";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { useApiList, useApiResource } from "@hr/ui/hooks/use-api";
import { PlanCard } from "@/components/billing/plan-card";
import { PlanPickerDialog } from "@/components/billing/plan-picker-dialog";
import { UsageCard } from "@/components/billing/usage-card";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";

const PAGE_SIZE = 10;

function InvoicesCard() {
  const { t } = useI18n();
  const f = useFormat();
  const period = useInvoicePeriod();
  const [status, setStatus] = React.useState<MyInvoiceStatus | "">("");
  const [page, setPage] = React.useState(1);
  React.useEffect(() => setPage(1), [status]);
  const load = React.useCallback(
    (signal: AbortSignal) =>
      api.billing.invoices.list({ status: status || undefined, page, pageSize: PAGE_SIZE }, signal),
    [status, page],
  );
  const { state, reload } = useApiList(load, t("billing.my.invoicesLoadFailed"));

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>{t("billing.my.invoicesTitle")}</CardTitle>
        <div className="flex items-center gap-2">
          <Label htmlFor="invoice-status" className="sr-only">
            {t("billing.my.statusFilter")}
          </Label>
          <NativeSelect
            id="invoice-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as MyInvoiceStatus | "")}
          >
            <NativeSelectOption value="">{t("billing.my.allStatuses")}</NativeSelectOption>
            {MY_INVOICE_STATUSES.map((s) => (
              <NativeSelectOption key={s} value={s}>
                {t(`billing.status.${s}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {state.kind === "loading" ? (
          <LoadingState />
        ) : state.kind === "forbidden" ? (
          <ForbiddenState message={state.message} />
        ) : state.kind === "error" ? (
          <ErrorState message={state.message} onRetry={reload} />
        ) : state.items.length === 0 ? (
          <EmptyState message={t("billing.my.invoicesEmpty")} />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("billing.number")}</TableHead>
                  <TableHead>{t("billing.period")}</TableHead>
                  <TableHead>{t("billing.dueDate")}</TableHead>
                  <TableHead>{t("common.status")}</TableHead>
                  <TableHead className="text-right">{t("billing.total")}</TableHead>
                  <TableHead className="text-right">{t("billing.balance")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {state.items.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell>
                      <Link
                        href={`/billing/invoices/${encodeURIComponent(inv.id)}`}
                        className="text-primary font-mono font-medium underline-offset-4 hover:underline"
                      >
                        {inv.number}
                      </Link>
                    </TableCell>
                    <TableCell className="tabular-nums">{period(inv)}</TableCell>
                    <TableCell className="tabular-nums">{f.date(inv.dueDate)}</TableCell>
                    <TableCell>
                      <InvoiceStatusBadge status={inv.status} overdue={inv.overdue} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Money value={inv.total} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Money value={inv.balance} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <PaginationBar
              page={page}
              totalPages={state.pagination.totalPages}
              totalItems={state.pagination.totalItems}
              onPageChange={setPage}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function BillingView() {
  const { t } = useI18n();
  const loadPlan = React.useCallback((signal: AbortSignal) => api.billing.plan(signal), []);
  const loadUsage = React.useCallback((signal: AbortSignal) => api.billing.usage(signal), []);
  const plan = useApiResource(loadPlan, t("billing.my.loadFailed"));
  const usage = useApiResource(loadUsage, t("billing.my.usageLoadFailed"));
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [invoicesKey, setInvoicesKey] = React.useState(0);
  const online = plan.state.kind === "ok" && plan.state.data.onlinePayment;
  const openPicker = online ? () => setPickerOpen(true) : undefined;

  return (
    <>
      <PageHeader title={t("nav.billing")} description={t("billing.my.description")} />
      {plan.state.kind === "forbidden" ? (
        <ForbiddenState message={plan.state.message} />
      ) : (
        <>
          {plan.state.kind === "loading" ? (
            <LoadingState rows={4} />
          ) : plan.state.kind === "error" || plan.state.kind === "notFound" ? (
            <ErrorState message={plan.state.message} onRetry={plan.reload} />
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              <PlanCard plan={plan.state.data} onChoosePlan={openPicker} />
              {plan.state.data.subscribed ? (
                usage.state.kind === "loading" ? (
                  <LoadingState rows={4} />
                ) : usage.state.kind === "ok" ? (
                  <UsageCard usage={usage.state.data} onViewPlans={openPicker} />
                ) : usage.state.kind === "forbidden" ? null : (
                  <ErrorState message={usage.state.message} onRetry={usage.reload} />
                )
              ) : null}
            </div>
          )}
          {/* a new key remounts the list after a checkout created an invoice */}
          <InvoicesCard key={invoicesKey} />
          <PlanPickerDialog
            open={pickerOpen}
            onOpenChange={setPickerOpen}
            onCheckout={() => setInvoicesKey((k) => k + 1)}
          />
        </>
      )}
    </>
  );
}
