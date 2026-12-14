"use client";

import * as React from "react";
import Link from "next/link";
import { type ApprovalItemOutput, type ApprovalKind, APPROVAL_KINDS } from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Card, CardContent } from "@hr/ui/components/card";
import { Label } from "@hr/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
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
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";

const PAGE_SIZE = 20;

/** Where each kind is decided. The unified inbox only lists; the owning module applies its rules. */
const DECIDE_AT: Record<ApprovalKind, string> = {
  leave: "/leave/inbox",
  overtime: "/overtime/inbox",
  attendance_event: "/attendance/approvals",
  attendance_correction: "/attendance/corrections",
};

/** PRD 3.7: one inbox for leave, overtime, out-of-range attendance and attendance corrections. */
export function UnifiedInboxView() {
  const t = useT();
  const fmt = useFormat();
  const [kind, setKind] = React.useState<"" | ApprovalKind>("");
  const [page, setPage] = React.useState(1);

  React.useEffect(() => setPage(1), [kind]);

  const load = React.useCallback(
    (signal: AbortSignal) =>
      api.approvals.inbox({ kind: kind || undefined, page, pageSize: PAGE_SIZE }, signal),
    [kind, page],
  );
  const { state, reload } = useApiList(load, t("unifiedInbox.loadFailed"));

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader title={t("nav.unifiedInbox")} description={t("unifiedInbox.description")} />
      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:w-72">
            <Label htmlFor="ui-kind">{t("unifiedInbox.kindLabel")}</Label>
            <NativeSelect
              id="ui-kind"
              value={kind}
              onChange={(e) => setKind(e.target.value as "" | ApprovalKind)}
            >
              <NativeSelectOption value="">{t("unifiedInbox.allKinds")}</NativeSelectOption>
              {APPROVAL_KINDS.map((k) => (
                <NativeSelectOption key={k} value={k}>
                  {t(`unifiedInbox.kind.${k}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>

          {state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.items.length === 0 ? (
            <EmptyState title={t("unifiedInbox.emptyTitle")} message={t("unifiedInbox.empty")} />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("unifiedInbox.item")}</TableHead>
                    <TableHead>{t("unifiedInbox.employee")}</TableHead>
                    <TableHead>{t("unifiedInbox.submitted")}</TableHead>
                    <TableHead className="text-right">{t("unifiedInbox.open")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((item: ApprovalItemOutput) => (
                    <TableRow key={`${item.kind}:${item.id}`} className="align-top">
                      <TableCell>
                        <div className="font-medium">{t(`unifiedInbox.kind.${item.kind}`)}</div>
                        <div className="text-small text-text-muted">{item.summary}</div>
                      </TableCell>
                      <TableCell>{item.employeeName}</TableCell>
                      <TableCell>{fmt.dateTime(item.submittedAt)}</TableCell>
                      <TableCell className="text-right">
                        <Link
                          href={DECIDE_AT[item.kind]}
                          className="text-small text-primary font-medium underline-offset-4 hover:underline"
                        >
                          {t("unifiedInbox.open")}
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <PaginationBar
                page={state.pagination.page}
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
