import type { CreateTemplateInput, TemplateOutput } from "@hr/api/merchant";
import type { TemplateValues } from "./schemas";

type DayValue = TemplateValues["days"][number];

/** One editable row per cycle day; "none" = leave unassigned when applied. */
export function resizeDays(days: DayValue[], cycleDays: number): DayValue[] {
  const n = Math.max(1, Math.min(56, Math.trunc(cycleDays) || 1));
  return Array.from(
    { length: n },
    (_, i) => days.find((d) => d.dayIndex === i) ?? { dayIndex: i, type: "none", shiftId: "" },
  );
}

export function emptyTemplateValues(): TemplateValues {
  return { name: "", description: "", cycleDays: 7, days: resizeDays([], 7) };
}

export function templateToValues(tpl: TemplateOutput): TemplateValues {
  const days: DayValue[] = tpl.days.map((d) => ({
    dayIndex: d.dayIndex,
    type: d.type,
    shiftId: d.shiftId ?? "",
  }));
  return {
    name: tpl.name,
    description: tpl.description,
    cycleDays: tpl.cycleDays,
    days: resizeDays(days, tpl.cycleDays),
  };
}

/** Drops "none" days (the backend leaves unlisted days unassigned). */
export function valuesToTemplateInput(v: TemplateValues): CreateTemplateInput {
  return {
    name: v.name,
    description: v.description || undefined,
    cycleDays: v.cycleDays,
    days: v.days
      .filter((d) => d.dayIndex < v.cycleDays && d.type !== "none")
      .map((d) =>
        d.type === "shift"
          ? { dayIndex: d.dayIndex, type: "shift" as const, shiftId: d.shiftId }
          : { dayIndex: d.dayIndex, type: "day_off" as const },
      ),
  };
}
