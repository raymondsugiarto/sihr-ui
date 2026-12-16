"use client";

import * as React from "react";
import type { BillingPlanOutput } from "@hr/api/merchant";
import { formatMoney } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@hr/ui/components/card";
import { EmptyState } from "@hr/ui/components/states";
import { useFormat } from "@/components/tenant-provider";

const TONE = {
  trial: "info",
  active: "success",
  past_due: "warning",
  cancelled: "secondary",
  free: "outline",
  enterprise: "success",
} as const;

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4">
      <dt className="text-small text-text-muted">{label}</dt>
      <dd className="text-body sm:text-right">{children || "—"}</dd>
    </div>
  );
}

interface PlanCardProps {
  plan: BillingPlanOutput;
  /** Opens the plan picker; omitted when plans cannot be bought online. */
  onChoosePlan?: () => void;
}

/** The company's plan and how it is billed; an empty state while there is no subscription. */
export function PlanCard({ plan, onChoosePlan }: PlanCardProps) {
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
  const notice =
    plan.status === "trial"
      ? t("billing.my.trialBody")
      : plan.status === "free"
        ? t("billing.my.freeBody")
        : plan.status === "past_due" && plan.periodEnd
          ? t("billing.my.pastDueBody")
          : null;
  const canBuy =
    Boolean(onChoosePlan) && plan.kind !== "enterprise" && plan.status !== "enterprise";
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
        {notice ? <p className="text-small text-text-muted">{notice}</p> : null}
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
          {plan.periodEnd ? (
            <Row label={t("billing.my.periodEnds")}>{f.date(plan.periodEnd)}</Row>
          ) : (
            <Row label={t("billing.my.nextInvoice")}>{f.date(plan.nextInvoiceDate)}</Row>
          )}
          {plan.contractNumber ? (
            <Row label={t("billing.my.contract")}>
              <span className="font-mono">{plan.contractNumber}</span>
            </Row>
          ) : null}
          {plan.contractEnd ? (
            <Row label={t("billing.my.contractEnds")}>{f.date(plan.contractEnd)}</Row>
          ) : null}
          {plan.selfieRetentionDays > 0 ? (
            <Row label={t("billing.my.selfieRetention")}>
              {t("billing.my.days", { days: plan.selfieRetentionDays })}
            </Row>
          ) : null}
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
        {canBuy ? (
          <Button onClick={onChoosePlan}>
            {plan.status === "trial" || plan.status === "free"
              ? t("billing.my.choosePlan")
              : t("billing.my.renew")}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
