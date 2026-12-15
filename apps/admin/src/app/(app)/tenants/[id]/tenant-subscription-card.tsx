"use client";

import * as React from "react";
import Link from "next/link";
import { ApiError } from "@hr/api/core";
import type { PlatformTenantOutput } from "@hr/api/platform";
import { formatCivilDate } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Money } from "@hr/ui/components/billing/invoice-parts";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@hr/ui/components/card";
import { ErrorState, LoadingState } from "@hr/ui/components/states";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { useAuth } from "@/components/auth-provider";
import { SubscriptionDialog } from "@/components/billing/subscription-dialog";
import { api } from "@/lib/api";

const TONE = {
  trial: "info",
  active: "success",
  past_due: "warning",
  cancelled: "secondary",
} as const;

/** Billing subscription of a company, on its detail page. Billing roles only (finance, super admin). */
export function TenantSubscriptionCard({ tenant }: { tenant: PlatformTenantOutput }) {
  const { t, locale } = useI18n();
  const { can } = useAuth();
  const [open, setOpen] = React.useState(false);
  const canRead = can("billing.read");
  const load = React.useCallback(
    async (signal: AbortSignal) => {
      if (!canRead) return null; // support staff never reach the billing API
      try {
        return await api.billing.subscriptions.get(tenant.id, signal);
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) return null;
        throw err;
      }
    },
    [tenant.id, canRead],
  );
  const { state, reload } = useApiResource(load, t("admin.billing.sub.loadFailed"));

  if (!canRead) return null;
  const sub = state.kind === "ok" ? state.data : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("admin.tenants.subscription")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {state.kind === "loading" ? (
          <LoadingState rows={2} />
        ) : state.kind === "error" || state.kind === "notFound" || state.kind === "forbidden" ? (
          <ErrorState message={state.message} onRetry={reload} />
        ) : sub ? (
          <dl className="space-y-3">
            <div className="flex justify-between gap-4">
              <dt className="text-small text-text-muted">{t("admin.billing.subs.plan")}</dt>
              <dd>
                {sub.planName} · {t(`billing.cycle.${sub.billingCycle}`)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-small text-text-muted">{t("common.status")}</dt>
              <dd>
                <Badge variant={TONE[sub.status]}>{t(`billing.subStatus.${sub.status}`)}</Badge>
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-small text-text-muted">{t("admin.billing.subs.nextInvoice")}</dt>
              <dd className="tabular-nums">{formatCivilDate(sub.nextInvoiceDate, locale)}</dd>
            </div>
            {sub.customMonthlyPrice !== null ? (
              <div className="flex justify-between gap-4">
                <dt className="text-small text-text-muted">
                  {t("admin.billing.subs.customPrice")}
                </dt>
                <dd>
                  <Money value={sub.customMonthlyPrice} />
                </dd>
              </div>
            ) : null}
            {sub.discountPercent > 0 ? (
              <div className="flex justify-between gap-4">
                <dt className="text-small text-text-muted">{t("admin.billing.subs.discount")}</dt>
                <dd>
                  {sub.discountPercent}% · {sub.discountReason}
                </dd>
              </div>
            ) : null}
          </dl>
        ) : (
          <p className="text-small text-text-muted">{t("admin.tenants.subscriptionNone")}</p>
        )}
        {state.kind === "ok" ? (
          <div className="flex flex-wrap gap-2">
            {can("billing.write") && tenant.status !== "terminated" ? (
              <Button variant="outline" onClick={() => setOpen(true)}>
                {sub ? t("admin.tenants.subscriptionEdit") : t("admin.tenants.subscriptionSet")}
              </Button>
            ) : null}
            <Button
              nativeButton={false}
              variant="ghost"
              render={<Link href={`/billing/invoices?search=${encodeURIComponent(tenant.name)}`} />}
            >
              {t("admin.tenants.subscriptionInvoices")}
            </Button>
          </div>
        ) : null}
      </CardContent>
      <SubscriptionDialog
        open={open}
        onOpenChange={setOpen}
        tenant={{ value: tenant.id, label: tenant.name, description: tenant.code }}
        onSaved={reload}
      />
    </Card>
  );
}
