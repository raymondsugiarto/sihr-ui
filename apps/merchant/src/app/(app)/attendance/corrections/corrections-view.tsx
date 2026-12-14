"use client";

import * as React from "react";
import { CheckIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import type { CorrectionOutput, CorrectionStatus } from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent } from "@hr/ui/components/card";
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
import { ReviewDialog, type ReviewMode } from "@/components/review-dialog";
import { CorrectionStatusBadge } from "@/components/status-badges";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";

const STATUSES: CorrectionStatus[] = ["pending", "approved", "rejected", "cancelled"];

/** FR-3.8: manual attendance correction requests (forgot to clock) with approval. */
export function CorrectionsView() {
  const t = useT();
  const fmt = useFormat();
  const [status, setStatus] = React.useState<CorrectionStatus | "">("pending");
  const [page, setPage] = React.useState(1);
  const [review, setReview] = React.useState<{ mode: ReviewMode; item: CorrectionOutput } | null>(
    null,
  );

  React.useEffect(() => setPage(1), [status]);

  const load = React.useCallback(
    (signal: AbortSignal) =>
      api.attendance.listCorrections({ status: status || undefined, page, pageSize: 20 }, signal),
    [status, page],
  );
  const { state, reload } = useApiList(load, t("corrections.loadFailed"));

  async function submitReview(note: string) {
    if (!review) return;
    const { mode, item } = review;
    if (mode === "approve")
      await api.attendance.approveCorrection(item.id, { note: note || undefined });
    else await api.attendance.rejectCorrection(item.id, { note });
    toast.success(mode === "approve" ? t("corrections.approved") : t("corrections.rejected"));
    reload();
  }

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader title={t("nav.corrections")} description={t("corrections.description")} />
      <Card>
        <CardContent className="space-y-4">
          <NativeSelect
            value={status}
            onChange={(e) => setStatus(e.target.value as CorrectionStatus | "")}
            aria-label={t("common.status")}
          >
            <NativeSelectOption value="">{t("common.allStatuses")}</NativeSelectOption>
            {STATUSES.map((s) => (
              <NativeSelectOption key={s} value={s}>
                {t(`correctionStatus.${s}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.items.length === 0 ? (
            <EmptyState message={t("corrections.empty")} />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("attendance.employee")}</TableHead>
                    <TableHead>{t("attendance.workDate")}</TableHead>
                    <TableHead>{t("attendance.event")}</TableHead>
                    <TableHead>{t("corrections.requestedTime", { zone: fmt.zone })}</TableHead>
                    <TableHead>{t("attendance.reason")}</TableHead>
                    <TableHead>{t("common.status")}</TableHead>
                    <TableHead className="text-right">{t("common.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((c) => (
                    <TableRow key={c.id} className="align-top">
                      <TableCell className="font-medium">
                        {c.employeeName ?? c.employeeId.slice(0, 8)}
                      </TableCell>
                      <TableCell className="tabular-nums">{fmt.date(c.workDate)}</TableCell>
                      <TableCell>{t(`eventType.${c.eventType}`)}</TableCell>
                      <TableCell className="tabular-nums">{fmt.dateTime(c.requestedAt)}</TableCell>
                      <TableCell className="max-w-xs whitespace-normal">
                        {c.reason}
                        {c.reviewNote ? (
                          <div className="text-caption text-text-muted pt-1">
                            {t("corrections.note", { note: c.reviewNote })}
                          </div>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        <CorrectionStatusBadge status={c.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        {c.status === "pending" ? (
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="outline"
                              size="icon"
                              aria-label={t("review.approve")}
                              onClick={() => setReview({ mode: "approve", item: c })}
                            >
                              <CheckIcon aria-hidden />
                            </Button>
                            <Button
                              variant="destructive"
                              size="icon"
                              aria-label={t("review.reject")}
                              onClick={() => setReview({ mode: "reject", item: c })}
                            >
                              <XIcon aria-hidden />
                            </Button>
                          </div>
                        ) : (
                          <span className="text-caption text-text-muted">
                            {fmt.dateTime(c.reviewedAt)}
                          </span>
                        )}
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
      <ReviewDialog
        mode={review?.mode ?? "approve"}
        open={review !== null}
        onOpenChange={(o) => !o && setReview(null)}
        title={
          review
            ? t(
                review.mode === "approve" ? "corrections.approveTitle" : "corrections.rejectTitle",
                {
                  name: review.item.employeeName ?? "",
                },
              )
            : ""
        }
        description={
          review
            ? `${t(`eventType.${review.item.eventType}`)} · ${fmt.dateTime(review.item.requestedAt)}`
            : undefined
        }
        onSubmit={submitReview}
      />
    </>
  );
}
