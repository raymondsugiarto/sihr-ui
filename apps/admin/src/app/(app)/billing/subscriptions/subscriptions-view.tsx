"use client";

import * as React from "react";
import Link from "next/link";
import { PencilIcon, PlusIcon } from "lucide-react";
import { SUBSCRIPTION_STATUSES, type SubscriptionStatus } from "@hr/api/core";
import type { SubscriptionOutput } from "@hr/api/platform";
import { formatCivilDate } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent } from "@hr/ui/components/card";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { PageHeader } from "@hr/ui/components/page-header";
import { PaginationBar } from "@hr/ui/components/pagination-bar";
import type { SelectOption } from "@hr/ui/components/search-select";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { useApiList } from "@hr/ui/hooks/use-api";
import { useAuth } from "@/components/auth-provider";
import { SubscriptionDialog } from "@/components/billing/subscription-dialog";
import { Money } from "@hr/ui/components/billing/invoice-parts";
import { api } from "@/lib/api";
import { MarkPastDueDialog } from "./mark-past-due-dialog";

const TONE = {
  trial: "info",
  active: "success",
  past_due: "warning",
  cancelled: "secondary",
  free: "outline",
  enterprise: "success",
} as const;

export function SubscriptionsView() {
  const { t, locale } = useI18n();
  const { can } = useAuth();
  const write = can("billing.write");
  const [status, setStatus] = React.useState<SubscriptionStatus | "">("");
  const [page, setPage] = React.useState(1);
  const [markOpen, setMarkOpen] = React.useState(false);
  const [dialog, setDialog] = React.useState<{ tenant: SelectOption | null } | null>(null);

  React.useEffect(() => setPage(1), [status]);
  const load = React.useCallback(
    (signal: AbortSignal) =>
      api.billing.subscriptions.list({ status: status || undefined, page, pageSize: 20 }, signal),
    [status, page],
  );
  const { state, reload } = useApiList(load, t("admin.billing.subs.loadFailed"));

  function editRow(s: SubscriptionOutput) {
    setDialog({ tenant: { value: s.tenantId, label: s.tenantName, description: s.tenantCode } });
  }

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={t("admin.nav.subscriptions")}
        description={t("admin.billing.subs.description")}
        actions={
          write ? (
            <>
              <Button variant="outline" onClick={() => setMarkOpen(true)}>
                {t("admin.billing.subs.markPastDue")}
              </Button>
              <Button onClick={() => setDialog({ tenant: null })}>
                <PlusIcon aria-hidden /> {t("admin.billing.subs.add")}
              </Button>
            </>
          ) : null
        }
      />
      <Card>
        <CardContent className="space-y-4">
          <NativeSelect
            value={status}
            onChange={(e) => setStatus(e.target.value as SubscriptionStatus | "")}
            aria-label={t("common.status")}
          >
            <NativeSelectOption value="">{t("common.allStatuses")}</NativeSelectOption>
            {SUBSCRIPTION_STATUSES.map((s) => (
              <NativeSelectOption key={s} value={s}>
                {t(`billing.subStatus.${s}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.items.length === 0 ? (
            <EmptyState message={t("admin.billing.subs.empty")} />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("billing.company")}</TableHead>
                    <TableHead>{t("admin.billing.subs.plan")}</TableHead>
                    <TableHead>{t("admin.billing.subs.cycle")}</TableHead>
                    <TableHead>{t("common.status")}</TableHead>
                    <TableHead>{t("admin.billing.subs.nextInvoice")}</TableHead>
                    <TableHead>{t("admin.billing.subs.trialEnds")}</TableHead>
                    <TableHead>{t("admin.billing.subs.discount")}</TableHead>
                    {write ? (
                      <TableHead className="w-16 text-right">
                        <span className="sr-only">{t("common.actions")}</span>
                      </TableHead>
                    ) : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell>
                        <Link
                          href={`/tenants/${s.tenantId}`}
                          className="text-primary font-medium underline-offset-4 hover:underline"
                        >
                          {s.tenantName}
                        </Link>
                        <div className="text-caption text-text-muted font-mono">{s.tenantCode}</div>
                      </TableCell>
                      <TableCell>
                        {s.planName}
                        {s.customMonthlyPrice !== null ? (
                          <div className="text-caption text-text-muted">
                            {t("admin.billing.subs.customPrice")}:{" "}
                            <Money value={s.customMonthlyPrice} />
                          </div>
                        ) : null}
                      </TableCell>
                      <TableCell>{t(`billing.cycle.${s.billingCycle}`)}</TableCell>
                      <TableCell>
                        <Badge variant={TONE[s.status]}>{t(`billing.subStatus.${s.status}`)}</Badge>
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {formatCivilDate(s.nextInvoiceDate, locale)}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {formatCivilDate(s.trialEndsAt, locale)}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {s.discountPercent > 0 ? `${s.discountPercent}%` : "—"}
                      </TableCell>
                      {write ? (
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t("common.editItem", { name: s.tenantName })}
                            onClick={() => editRow(s)}
                          >
                            <PencilIcon aria-hidden />
                          </Button>
                        </TableCell>
                      ) : null}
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
      <SubscriptionDialog
        open={dialog !== null}
        onOpenChange={(o) => !o && setDialog(null)}
        tenant={dialog?.tenant ?? null}
        onSaved={reload}
      />
      <MarkPastDueDialog open={markOpen} onOpenChange={setMarkOpen} onDone={reload} />
    </>
  );
}
