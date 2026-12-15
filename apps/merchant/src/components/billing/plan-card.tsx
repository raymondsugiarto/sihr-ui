"use client";

import * as React from "react";
import type { BillingPlanOutput } from "@hr/api/merchant";
import { formatMoney } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@hr/ui/components/card";
import { EmptyState } from "@hr/ui/components/states";
import { useFormat } from "@/components/tenant-provider";

const TONE = {
  trial: "info",
  active: "success",
  past_due: "warning",
  cancelled: "secondary",
} as const;

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4">
      <dt className="text-small text-text-muted">{label}</dt>
      <dd className="text-body sm:text-right">{children || "—"}</dd>
    </div>
  );
}

/** The company's plan and how it is billed; an empty state while there is no subscription. */
export function PlanCard({ plan }: { plan: BillingPlanOutput }) {
  const { t, locale } = useI18n();
  const f = useFormat();
  if (!plan.subscribed) {
    return (
      <EmptyState
        title={t("billing.my.noSubscriptionTitle")}
        message={t("billing.my.noSubscriptionBody")}
      />
    );
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          {t("billing.my.planTitle")}
          {plan.status ? (
            <Badge variant={TONE[plan.status]}>{t(`billing.subStatus.${plan.status}`)}</Badge>
          ) : null}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <dl className="space-y-3">
          <Row label={t("billing.my.plan")}>
            <span className="font-medium">{plan.planName}</span>{" "}
            <span className="text-text-muted font-mono">{plan.planCode}</span>
          </Row>
          <Row label={t("billing.my.cycle")}>
            {plan.billingCycle ? t(`billing.cycle.${plan.billingCycle}`) : ""}
          </Row>
          <Row label={t("billing.my.price")}>
            <span className="tabular-nums">{formatMoney(plan.price, locale)}</span>
            {plan.discountPercent > 0 ? (
              <span className="text-small text-text-muted block">
                {t("billing.my.discount", { percent: plan.discountPercent })}
              </span>
            ) : null}
          </Row>
          <Row label={t("billing.my.startDate")}>{f.date(plan.startDate)}</Row>
          <Row label={t("billing.my.nextInvoice")}>{f.date(plan.nextInvoiceDate)}</Row>
          {plan.trialEndsAt ? (
            <Row label={t("billing.my.trialEnds")}>{f.date(plan.trialEndsAt)}</Row>
          ) : null}
        </dl>
        {plan.features.length > 0 ? (
          <div className="space-y-2">
            <p className="text-small text-text-muted">{t("billing.my.features")}</p>
            <ul className="flex flex-wrap gap-1">
              {plan.features.map((feature) => (
                <li key={feature}>
                  <Badge variant="outline">{feature}</Badge>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
