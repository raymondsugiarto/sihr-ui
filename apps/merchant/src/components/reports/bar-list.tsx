import { formatNumber } from "@hr/core/format";
import type { Locale } from "@hr/core/locale";
import { barStep } from "@/lib/reports";

/** Literal classes (Tailwind cannot see dynamically built ones): step n is n * 5% wide. */
const WIDTH = [
  "w-0",
  "w-[5%]",
  "w-[10%]",
  "w-[15%]",
  "w-[20%]",
  "w-[25%]",
  "w-[30%]",
  "w-[35%]",
  "w-[40%]",
  "w-[45%]",
  "w-[50%]",
  "w-[55%]",
  "w-[60%]",
  "w-[65%]",
  "w-[70%]",
  "w-[75%]",
  "w-[80%]",
  "w-[85%]",
  "w-[90%]",
  "w-[95%]",
  "w-full",
] as const;

export interface BarItem {
  id: string;
  name: string;
  count: number;
}

/** Horizontal bars (plain CSS) with the name and the exact number beside each bar. */
export function BarList({ items, locale }: { items: BarItem[]; locale: Locale }) {
  const max = Math.max(0, ...items.map((i) => i.count));
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.id || item.name} className="space-y-1">
          <div className="text-small flex items-baseline justify-between gap-2">
            <span className="truncate">{item.name}</span>
            <span className="font-medium tabular-nums">{formatNumber(item.count, locale)}</span>
          </div>
          <div aria-hidden className="bg-muted h-2 overflow-hidden rounded-full">
            <div className={`bg-primary h-full rounded-full ${WIDTH[barStep(item.count, max)]}`} />
          </div>
        </li>
      ))}
    </ul>
  );
}
