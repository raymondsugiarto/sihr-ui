"use client";

import type { TenantStatus } from "@hr/api/platform";
import { useT } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";

const TONE = {
  trial: "info",
  active: "success",
  suspended: "warning",
  terminated: "destructive",
} as const;

export function TenantStatusBadge({ status }: { status: TenantStatus }) {
  const t = useT();
  return <Badge variant={TONE[status]}>{t(`tenantStatus.${status}`)}</Badge>;
}
