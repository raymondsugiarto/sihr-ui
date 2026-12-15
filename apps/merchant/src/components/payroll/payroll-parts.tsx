"use client";

import * as React from "react";
import { CheckIcon } from "lucide-react";
import type { RunStatus } from "@hr/api/merchant";
import { formatMoney } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { TableHead } from "@hr/ui/components/table";
import { cn } from "@hr/ui/lib/utils";
import { RUN_STATUS_LABEL, RUN_STATUS_TONE, RUN_STEPS, stepIndex } from "@/lib/payroll";

/** Whole rupiah in the UI locale (never decimals). */
export function Money({
  value,
  className,
}: {
  value: number | null | undefined;
  className?: string;
}) {
  const { locale } = useI18n();
  return <span className={cn("tabular-nums", className)}>{formatMoney(value, locale)}</span>;
}

export function RunStatusBadge({ status }: { status: RunStatus }) {
  const { t } = useI18n();
  return <Badge variant={RUN_STATUS_TONE[status]}>{t(RUN_STATUS_LABEL[status])}</Badge>;
}

/** Column header with the right scope for screen readers. */
export function ColHead({
  children,
  numeric,
  className,
}: {
  children: React.ReactNode;
  numeric?: boolean;
  className?: string;
}) {
  return (
    <TableHead scope="col" className={cn(numeric && "text-right", className)}>
      {children}
    </TableHead>
  );
}

/** One total of the run summary. */
export function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-h3 tabular-nums">{children}</CardTitle>
      </CardHeader>
    </Card>
  );
}

/** Draft > Calculated > Approved > Locked; a voided run shows no progress, only its badge. */
export function RunStepper({ status }: { status: RunStatus }) {
  const { t } = useI18n();
  const current = stepIndex(status);
  return (
    <ol aria-label={t("payroll.run.stepper")} className="flex flex-wrap items-center gap-2">
      {RUN_STEPS.map((step, i) => {
        const done = current > i || status === "locked";
        const active = current === i && status !== "locked";
        return (
          <li
            key={step}
            aria-current={active ? "step" : undefined}
            className={cn(
              "text-small flex min-h-10 items-center gap-2 rounded-lg border px-3",
              active && "border-primary text-primary font-medium",
              done && "text-text-muted",
              current < i && "text-text-muted",
              status === "voided" && "opacity-50",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "flex size-5 items-center justify-center rounded-full border text-xs",
                done && "bg-primary text-primary-foreground border-primary",
              )}
            >
              {done ? <CheckIcon className="size-3" /> : i + 1}
            </span>
            {t(RUN_STATUS_LABEL[step])}
            <span className="sr-only">
              {active
                ? `(${t("payroll.run.currentStep")})`
                : done
                  ? `(${t("payroll.run.doneStep")})`
                  : ""}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
