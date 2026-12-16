"use client";

import * as React from "react";
import type { BillingUsageOutput } from "@hr/api/merchant";
import { formatMoney, formatNumber } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Card, CardContent, CardHeader, CardTitle } from "@hr/ui/components/card";
import { cn } from "@hr/ui/lib/utils";
import { SuggestionBanner } from "./suggestion-banner";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4">
      <dt className="text-small text-text-muted">{label}</dt>
      <dd className="text-body tabular-nums sm:text-right">{children}</dd>
    </div>
  );
}

interface UsageCardProps {
  usage: BillingUsageOutput;
  /** Opens the plan picker from the upgrade suggestion. */
  onViewPlans?: () => void;
}

/** Employees against the plan limit (progress bar), what is included, and the estimated overage. */
export function UsageCard({ usage, onViewPlans }: UsageCardProps) {
  const { t, locale } = useI18n();
  const limited = usage.maxEmployees > 0;
  const full = limited && usage.employeeCount >= usage.maxEmployees;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("billing.my.usageTitle")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <p className="text-h3 tabular-nums">
            {limited
              ? t("billing.my.usageOf", {
                  count: formatNumber(usage.employeeCount, locale),
                  max: formatNumber(usage.maxEmployees, locale),
                })
              : formatNumber(usage.employeeCount, locale)}
          </p>
          {limited ? (
            <progress
              aria-label={t("billing.my.progress")}
              value={Math.min(usage.employeeCount, usage.maxEmployees)}
              max={usage.maxEmployees}
              className={cn(
                "bg-muted h-2 w-full appearance-none overflow-hidden rounded-full [&::-moz-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:rounded-full",
                full
                  ? "[&::-moz-progress-bar]:bg-danger [&::-webkit-progress-value]:bg-danger"
                  : "[&::-moz-progress-bar]:bg-primary [&::-webkit-progress-value]:bg-primary",
              )}
            />
          ) : null}
          {usage.atLimit ? (
            <p role="status" className="text-small text-danger">
              {t("billing.my.atLimit")}
            </p>
          ) : null}
        </div>
        {usage.suggestion ? (
          <SuggestionBanner
            suggestion={usage.suggestion}
            employeeCount={usage.employeeCount}
            onViewPlans={onViewPlans}
          />
        ) : null}
        <dl className="space-y-3">
          <Row label={t("billing.my.included")}>
            {formatNumber(usage.includedEmployees, locale)}
          </Row>
          {limited ? (
            <Row label={t("billing.my.remaining")}>
              {formatNumber(usage.remainingSlots, locale)}
            </Row>
          ) : null}
          <Row label={t("billing.my.overIncluded")}>{formatNumber(usage.overIncluded, locale)}</Row>
          <Row label={t("billing.my.perEmployee")}>
            {formatMoney(usage.perEmployeePrice, locale)}
          </Row>
          <Row label={t("billing.my.estimatedOverage")}>
            <span className="font-medium">{formatMoney(usage.estimatedOverage, locale)}</span>
          </Row>
        </dl>
        <p className="text-caption text-text-muted">{t("billing.my.usageNote")}</p>
      </CardContent>
    </Card>
  );
}
