"use client";

import { useI18n } from "@hr/core/i18n";
import type { OvertimeRequestOutput } from "@hr/api/merchant";
import { useFormat } from "@/components/tenant-provider";
import { formatHm, isRounded, timeRange } from "@/lib/overtime";

type TimeRequest = Pick<
  OvertimeRequestOutput,
  "workDate" | "startTime" | "endTime" | "crossesMidnight"
>;

/** Work date (tenant civil date) and the tenant-local time range. */
export function OvertimeWhen({ request }: { request: TimeRequest }) {
  const { t } = useI18n();
  const fmt = useFormat();
  return (
    <div>
      <div className="tabular-nums">{fmt.date(request.workDate)}</div>
      <div className="text-caption text-text-muted tabular-nums">
        {timeRange(request, t("overtime.nextDay"))}
      </div>
    </div>
  );
}

/** Requested time, with the rounded paid time underneath when they differ. */
export function OvertimeMinutes({
  request,
}: {
  request: Pick<OvertimeRequestOutput, "minutes" | "paidMinutes">;
}) {
  const { t } = useI18n();
  return (
    <div className="tabular-nums">
      <div>{formatHm(request.minutes)}</div>
      <div className="text-caption text-text-muted">
        {t("overtime.paid")}: {formatHm(request.paidMinutes)}
        {isRounded(request) ? " *" : ""}
      </div>
    </div>
  );
}
