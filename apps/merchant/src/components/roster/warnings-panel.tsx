"use client";

import { TriangleAlertIcon, XIcon } from "lucide-react";
import type { WarningOutput } from "@hr/api/merchant";
import { useI18n } from "@hr/core/i18n";
import { formatCivilDate } from "@hr/core/format";
import { Button } from "@hr/ui/components/button";

interface WarningsPanelProps {
  warnings: WarningOutput[];
  employeeName: (id: string) => string;
  onDismiss: () => void;
}

/** FR-4.6: roster validation warnings are shown but never block the write. */
export function WarningsPanel({ warnings, employeeName, onDismiss }: WarningsPanelProps) {
  const { t, locale } = useI18n();
  if (warnings.length === 0) return null;
  return (
    <div role="status" className="border-warning/50 bg-warning/10 rounded-lg border p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="text-body flex items-center gap-2 font-medium">
          <TriangleAlertIcon aria-hidden className="text-warning size-4" />
          {t("roster.warningsTitle", { count: warnings.length })}
        </p>
        <Button variant="ghost" size="icon" aria-label={t("common.dismiss")} onClick={onDismiss}>
          <XIcon aria-hidden />
        </Button>
      </div>
      <p className="text-caption text-text-muted pb-2">{t("roster.warningsHint")}</p>
      <ul className="text-small max-h-48 space-y-1 overflow-y-auto">
        {warnings.map((w, i) => (
          <li key={`${w.employeeId}-${w.date}-${w.code}-${i}`}>
            <span className="font-medium">{employeeName(w.employeeId)}</span> ·{" "}
            <span className="tabular-nums">{formatCivilDate(w.date, locale)}</span> ·{" "}
            <span>{t(`warning.${w.code}`)}</span>
            {w.message ? <span className="text-text-muted"> — {w.message}</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
