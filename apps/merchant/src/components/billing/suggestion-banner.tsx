"use client";

import * as React from "react";
import { SparklesIcon } from "lucide-react";
import type { PlanSuggestionOutput } from "@hr/api/merchant";
import { formatMoney, formatNumber } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";

interface SuggestionBannerProps {
  suggestion: PlanSuggestionOutput;
  employeeCount: number;
  /** Opens the plan picker; omitted when plans cannot be bought online. */
  onViewPlans?: () => void;
}

/** An upgrade recommendation: a cheaper plan for the headcount, one that fits, or Enterprise. */
export function SuggestionBanner({
  suggestion,
  employeeCount,
  onViewPlans,
}: SuggestionBannerProps) {
  const { t, locale } = useI18n();
  const count = formatNumber(employeeCount, locale);
  const body = suggestion.enterprise
    ? t("billing.suggest.enterprise")
    : suggestion.reason === "cheaper"
      ? t("billing.suggest.cheaper", {
          count,
          plan: suggestion.planName,
          newCost: formatMoney(suggestion.newMonthlyCost, locale),
          currentCost: formatMoney(suggestion.currentMonthlyCost, locale),
        })
      : t("billing.suggest.capacity", { plan: suggestion.planName, count });
  return (
    <div
      role="status"
      className="border-info/40 bg-info/10 flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex gap-3">
        <SparklesIcon aria-hidden className="text-info mt-0.5 size-5 shrink-0" />
        <div className="space-y-1">
          <p className="font-medium">
            {suggestion.enterprise
              ? t("billing.catalog.contactSales")
              : t("billing.suggest.title", { plan: suggestion.planName })}
          </p>
          <p className="text-small text-text-muted">{body}</p>
        </div>
      </div>
      {onViewPlans && !suggestion.enterprise ? (
        <Button variant="outline" onClick={onViewPlans}>
          {t("billing.suggest.view")}
        </Button>
      ) : null}
    </div>
  );
}
