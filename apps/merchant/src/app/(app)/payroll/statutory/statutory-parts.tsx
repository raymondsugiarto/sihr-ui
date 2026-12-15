"use client";

import * as React from "react";
import { AlertTriangleIcon } from "lucide-react";
import type { RuleVerification } from "@hr/api/merchant";
import { formatNumber } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { useFormat } from "@/components/tenant-provider";

/** A percentage in the UI locale, up to four decimals ("3.7%"). */
export function Percent({ value }: { value: number }) {
  const { locale } = useI18n();
  const text = new Intl.NumberFormat(locale === "id" ? "id-ID" : "en-US", {
    maximumFractionDigits: 4,
  }).format(value);
  return <span className="tabular-nums">{text}%</span>;
}

export function Count({ value }: { value: number }) {
  const { locale } = useI18n();
  return <span className="tabular-nums">{formatNumber(value, locale)}</span>;
}

/** In force / needs verification / confirmed badges of one rule version. */
export function RuleStatus({ row }: { row: RuleVerification }) {
  const { t } = useI18n();
  const fmt = useFormat();
  return (
    <span className="flex flex-wrap items-center gap-1">
      {row.inForce ? <Badge variant="info">{t("payroll.statutory.inForce")}</Badge> : null}
      {row.needsVerification ? (
        <Badge variant="warning">{t("payroll.statutory.needsVerification")}</Badge>
      ) : (
        <Badge
          variant="success"
          title={
            row.confirmedAt
              ? t("payroll.statutory.confirmedBy", {
                  name: row.confirmedBy,
                  date: fmt.dateTime(row.confirmedAt),
                })
              : undefined
          }
        >
          {t("payroll.statutory.confirmed")}
        </Badge>
      )}
    </span>
  );
}

/** The third-party-summary disclaimer the backend sends with every rule table. */
export function DisclaimerNote({ text }: { text: string }) {
  const { t } = useI18n();
  return (
    <p className="text-caption text-text-muted flex items-start gap-2">
      <AlertTriangleIcon aria-hidden className="text-warning mt-0.5 size-4 shrink-0" />
      <span>{text || t("payroll.statutory.notAdviceShort")}</span>
    </p>
  );
}

/** Heading of one effective-dated version of a rule table. */
export function VersionHeading({
  effectiveFrom,
  row,
  actions,
}: {
  effectiveFrom: string;
  row: RuleVerification;
  actions?: React.ReactNode;
}) {
  const { t } = useI18n();
  const fmt = useFormat();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-body-lg font-medium">
          {t("payroll.statutory.effectiveFrom", { date: fmt.date(effectiveFrom) })}
        </h3>
        <RuleStatus row={row} />
      </div>
      {actions}
    </div>
  );
}
