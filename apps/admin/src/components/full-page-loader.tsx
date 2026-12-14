"use client";

import { Loader2Icon } from "lucide-react";
import { useT } from "@hr/core/i18n";

export function FullPageLoader() {
  const t = useT();
  return (
    <div className="flex min-h-dvh items-center justify-center" aria-busy="true">
      <Loader2Icon aria-hidden className="text-text-muted size-6 animate-spin" />
      <span className="sr-only">{t("common.loading")}</span>
    </div>
  );
}
