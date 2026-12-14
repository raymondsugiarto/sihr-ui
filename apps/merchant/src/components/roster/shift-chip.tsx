"use client";

import { useT } from "@hr/core/i18n";
import type { AssignmentOutput, ShiftOutput } from "@hr/api/merchant";
import { cn } from "@hr/ui/lib/utils";
import { shiftTimeLabel } from "@/lib/roster";

/**
 * The shift colour is tenant data ("#RRGGBB"), so it is drawn as an SVG `fill` attribute
 * rather than a CSS style (no inline CSS).
 */
export function ColorDot({
  color,
  className,
}: {
  color: string | null | undefined;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 10 10" aria-hidden className={cn("size-2.5 shrink-0", className)}>
      {color ? (
        <circle cx="5" cy="5" r="5" fill={color} />
      ) : (
        <circle cx="5" cy="5" r="4" className="fill-none stroke-current" />
      )}
    </svg>
  );
}

export function ShiftLabel({
  shift,
}: {
  shift: Pick<ShiftOutput, "code" | "name" | "startTime" | "endTime" | "color">;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <ColorDot color={shift.color} />
      <span className="font-medium">{shift.name}</span>
      <span className="text-caption text-text-muted tabular-nums">{shiftTimeLabel(shift)}</span>
    </span>
  );
}

interface AssignmentChipProps {
  assignment: AssignmentOutput;
  /** Hide the draft marker (team view shows published only). */
  hideStatus?: boolean;
}

/** Compact content of a roster grid cell. */
export function AssignmentChip({ assignment: a, hideStatus }: AssignmentChipProps) {
  const t = useT();
  const draft = !hideStatus && a.status === "draft";
  if (a.type === "shift" && a.shift) {
    return (
      <span
        className={cn(
          "flex w-full min-w-0 flex-col items-start gap-0.5 text-left",
          draft && "opacity-80",
        )}
      >
        <span className="flex w-full items-center gap-1">
          <ColorDot color={a.shift.color} />
          <span className="text-caption truncate font-semibold">{a.shift.code}</span>
          {draft ? (
            <span className="text-caption text-text-muted ml-auto italic">
              {t("roster.draftShort")}
            </span>
          ) : null}
        </span>
        <span className="text-caption text-text-muted tabular-nums">{shiftTimeLabel(a.shift)}</span>
      </span>
    );
  }
  return (
    <span className="flex w-full flex-col items-start gap-0.5 text-left">
      <span className="text-caption font-medium">
        {a.type === "holiday" ? t("roster.holiday") : t("roster.dayOff")}
      </span>
      {draft ? (
        <span className="text-caption text-text-muted italic">{t("roster.draftShort")}</span>
      ) : null}
    </span>
  );
}
