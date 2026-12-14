"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  OVERTIME_SOURCES,
  type OvertimeRequestOutput,
  type OvertimeSource,
} from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Card, CardContent } from "@hr/ui/components/card";
import { Input } from "@hr/ui/components/input";
import { Label } from "@hr/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { PageHeader } from "@hr/ui/components/page-header";
import { PaginationBar } from "@hr/ui/components/pagination-bar";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { useApiList } from "@hr/ui/hooks/use-api";
import { OvertimeRequestDialog } from "@/components/overtime/overtime-request-dialog";
import { OvertimeTable } from "@/components/overtime/overtime-table";
import { ReviewDialog, type ReviewMode } from "@/components/review-dialog";
import { useFormat } from "@/components/tenant-provider";
import { useMasterData } from "@/hooks/use-master-data";
import { api } from "@/lib/api";
import { timeRange } from "@/lib/overtime";

const PAGE_SIZE = 20;

/** FR-6.2 approval inbox: pending overtime requests and claims the caller can decide. */
export function OvertimeInboxView() {
  const t = useT();
  const fmt = useFormat();
  const { departments } = useMasterData();
  const [departmentId, setDepartmentId] = React.useState("");
  const [source, setSource] = React.useState<OvertimeSource | "">("");
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [viewId, setViewId] = React.useState<string | null>(null);
  const [review, setReview] = React.useState<{
    mode: ReviewMode;
    request: OvertimeRequestOutput;
  } | null>(null);

  React.useEffect(() => setPage(1), [departmentId, source, startDate, endDate]);

  const load = React.useCallback(
    (signal: AbortSignal) =>
      api.overtime.inbox(
        {
          departmentId: departmentId || undefined,
          source: source || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          page,
          pageSize: PAGE_SIZE,
        },
        signal,
      ),
    [departmentId, source, startDate, endDate, page],
  );
  const { state, reload } = useApiList(load, t("overtime.inboxLoadFailed"));

  /** After a decision the row leaves the inbox; step back a page when it was the last one. */
  const changed = React.useCallback(() => {
    if (state.kind === "ok" && state.items.length === 1 && page > 1) setPage(page - 1);
    else reload();
  }, [state, page, reload]);

  /** A 422 from the rules re-check is thrown to the dialog, which shows the backend message. */
  async function submitReview(note: string) {
    if (!review) return;
    const { mode, request } = review;
    if (mode === "approve")
      await api.overtime.approveRequest(request.id, { note: note || undefined });
    else await api.overtime.rejectRequest(request.id, { note });
    toast.success(mode === "approve" ? t("overtime.approved") : t("overtime.rejected"));
    changed();
  }

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader title={t("nav.overtimeInbox")} description={t("overtime.inboxDescription")} />
      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            <div className="flex flex-col gap-2">
              <Label htmlFor="oi-dept">{t("employees.department")}</Label>
              <NativeSelect
                id="oi-dept"
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
              >
                <NativeSelectOption value="">{t("employees.allDepartments")}</NativeSelectOption>
                {departments.map((d) => (
                  <NativeSelectOption key={d.id} value={d.id}>
                    {d.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="oi-source">{t("overtime.source")}</Label>
              <NativeSelect
                id="oi-source"
                value={source}
                onChange={(e) => setSource(e.target.value as OvertimeSource | "")}
              >
                <NativeSelectOption value="">{t("overtime.allSources")}</NativeSelectOption>
                {OVERTIME_SOURCES.map((s) => (
                  <NativeSelectOption key={s} value={s}>
                    {t(`overtimeSource.${s}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="oi-from">{t("common.from")}</Label>
              <Input
                id="oi-from"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="oi-to">{t("common.to")}</Label>
              <Input
                id="oi-to"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          {state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.items.length === 0 ? (
            <EmptyState title={t("overtime.inboxEmptyTitle")} message={t("overtime.inboxEmpty")} />
          ) : (
            <>
              <OvertimeTable
                items={state.items}
                onView={(r) => setViewId(r.id)}
                onDecide={(mode, request) => setReview({ mode, request })}
              />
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
      <OvertimeRequestDialog
        requestId={viewId}
        onClose={() => setViewId(null)}
        onChanged={changed}
      />
      <ReviewDialog
        mode={review?.mode ?? "approve"}
        open={review !== null}
        onOpenChange={(o) => !o && setReview(null)}
        title={
          review
            ? t(review.mode === "approve" ? "overtime.approveTitle" : "overtime.rejectTitle", {
                name: review.request.employeeName,
              })
            : ""
        }
        description={
          review
            ? `${fmt.date(review.request.workDate)} · ${timeRange(review.request, t("overtime.nextDay"))}`
            : undefined
        }
        onSubmit={submitReview}
      />
    </>
  );
}
