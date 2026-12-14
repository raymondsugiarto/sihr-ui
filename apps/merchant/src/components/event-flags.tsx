"use client";

import { useT } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { flagLabelKey } from "@/lib/attendance";

export function EventFlags({ flags }: { flags: string[] }) {
  const t = useT();
  if (flags.length === 0) return <span className="text-text-muted">—</span>;
  return (
    <span className="flex flex-wrap gap-1">
      {flags.map((f) => {
        const key = flagLabelKey(f);
        return (
          <Badge key={f} variant={f === "mock_location" ? "destructive" : "warning"}>
            {key ? t(key) : f}
          </Badge>
        );
      })}
    </span>
  );
}
