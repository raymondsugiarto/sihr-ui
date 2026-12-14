"use client";

import { useT } from "@hr/core/i18n";
import { Card, CardContent } from "@hr/ui/components/card";
import { PageHeader } from "@hr/ui/components/page-header";
import { AuditLogList } from "@/components/audit-log-list";

export function AuditLogsView() {
  const t = useT();
  return (
    <>
      <PageHeader title={t("nav.auditLog")} description={t("audit.description")} />
      <Card>
        <CardContent>
          <AuditLogList showFilters />
        </CardContent>
      </Card>
    </>
  );
}
