"use client";

import { useI18n } from "@hr/core/i18n";
import type { LeaveRequestOutput } from "@hr/api/merchant";
import { useFormat } from "@/components/tenant-provider";
import { formatUnits, halfDayParts } from "@/lib/leave";

/** "3 days" / "1 day" / "0.5 day". */
export function useDaysLabel() {
  const { t } = useI18n();
  return (n: number) =>
    t(n === 1 || n === 0.5 ? "leave.dayCount" : "leave.daysCount", { n: formatUnits(n) });
}

type RangeRequest = Pick<
  LeaveRequestOutput,
  "startDate" | "endDate" | "startHalfDay" | "endHalfDay" | "days"
>;

/** Date range (tenant civil dates) with half-day notes and the counted days. */
export function LeaveRange({ request }: { request: RangeRequest }) {
  const { t } = useI18n();
  const fmt = useFormat();
  const daysLabel = useDaysLabel();
  const parts = halfDayParts(request);
  const single = request.startDate === request.endDate;
  return (
    <div>
      <div className="tabular-nums">
        {single
          ? fmt.date(request.startDate)
          : `${fmt.date(request.startDate)} – ${fmt.date(request.endDate)}`}
      </div>
      <div className="text-caption text-text-muted">
        {daysLabel(request.days)}
        {single && parts.length > 0 ? ` · ${t("leave.halfDayOnly")}` : null}
        {!single && parts.includes("start") ? ` · ${t("leave.halfDayStart")}` : null}
        {!single && parts.includes("end") ? ` · ${t("leave.halfDayEnd")}` : null}
      </div>
    </div>
  );
}

export function EmployeeCell({ name, number }: { name: string; number?: string }) {
  return (
    <div>
      <div className="font-medium">{name}</div>
      {number ? <div className="text-caption text-text-muted font-mono">{number}</div> : null}
    </div>
  );
}
