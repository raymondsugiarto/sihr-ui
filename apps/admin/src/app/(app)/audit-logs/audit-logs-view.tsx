"use client";

import * as React from "react";
import { useI18n } from "@hr/core/i18n";
import { Card, CardContent } from "@hr/ui/components/card";
import { Input } from "@hr/ui/components/input";
import { PageHeader } from "@hr/ui/components/page-header";
import { PaginationBar } from "@hr/ui/components/pagination-bar";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { useApiList } from "@hr/ui/hooks/use-api";
import { useDebouncedValue } from "@hr/ui/hooks/use-debounced-value";
import { api } from "@/lib/api";
import { formatInstant } from "@/lib/format";

/** Every platform action (incl. failed logins) — PRD 3.8 "platform admin actions are all logged". */
export function PlatformAuditView() {
  const { t, locale } = useI18n();
  const [targetType, setTargetType] = React.useState("");
  const [action, setAction] = React.useState("");
  const dType = useDebouncedValue(targetType.trim(), 300);
  const dAction = useDebouncedValue(action.trim(), 300);
  const [page, setPage] = React.useState(1);

  React.useEffect(() => setPage(1), [dType, dAction]);

  const load = React.useCallback(
    (signal: AbortSignal) =>
      api.audit.list(
        { targetType: dType || undefined, action: dAction || undefined, page, pageSize: 20 },
        signal,
      ),
    [dType, dAction, page],
  );
  const { state, reload } = useApiList(load, t("audit.loadFailed"));

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader title={t("admin.nav.audit")} description={t("admin.audit.description")} />
      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={targetType}
              onChange={(e) => setTargetType(e.target.value)}
              placeholder={t("admin.audit.targetTypePlaceholder")}
              aria-label={t("admin.audit.target")}
              className="sm:max-w-xs"
            />
            <Input
              value={action}
              onChange={(e) => setAction(e.target.value)}
              placeholder={t("audit.actionPlaceholder")}
              aria-label={t("audit.action")}
              className="sm:max-w-xs"
            />
          </div>
          {state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.items.length === 0 ? (
            <EmptyState message={t("audit.empty")} />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("audit.when")}</TableHead>
                    <TableHead>{t("audit.actor")}</TableHead>
                    <TableHead>{t("audit.action")}</TableHead>
                    <TableHead>{t("admin.audit.target")}</TableHead>
                    <TableHead>{t("admin.audit.detail")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((a) => (
                    <TableRow key={a.id} className="align-top">
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {formatInstant(a.createdAt, locale)}
                      </TableCell>
                      <TableCell>
                        <div>{a.actorEmail || "—"}</div>
                        <div className="text-caption text-text-muted font-mono">{a.ip}</div>
                      </TableCell>
                      <TableCell className="text-small font-mono">{a.action}</TableCell>
                      <TableCell>
                        <div>{a.targetType || "—"}</div>
                        <div className="text-caption text-text-muted font-mono">
                          {a.targetId ? a.targetId.slice(0, 8) : ""}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-md whitespace-normal">
                        <code className="text-caption break-all">
                          {a.detail === null ? "—" : JSON.stringify(a.detail)}
                        </code>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <PaginationBar
                page={page}
                totalPages={state.pagination.totalPages}
                totalItems={state.pagination.totalItems}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>
    </>
  );
}
