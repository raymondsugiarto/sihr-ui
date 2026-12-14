"use client";

import * as React from "react";
import { CheckIcon, EyeIcon, PaperclipIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import type { LeaveRequestOutput } from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent } from "@hr/ui/components/card";
import { Input } from "@hr/ui/components/input";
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
import { EmployeeCell, LeaveRange } from "@/components/leave/leave-parts";
import { LeaveRequestDialog } from "@/components/leave/leave-request-dialog";
import { ReviewDialog, type ReviewMode } from "@/components/review-dialog";
import { useFormat } from "@/components/tenant-provider";
import { useLeaveTypes } from "@/hooks/use-leave-types";
import { useMasterData } from "@/hooks/use-master-data";
import { api } from "@/lib/api";

const PAGE_SIZE = 20;

/** FR-5.4 approval inbox: pending leave requests the caller can decide. */
export function LeaveInboxView() {
  const t = useT();
  const fmt = useFormat();
  const { departments } = useMasterData();
  const { types } = useLeaveTypes();
  const [departmentId, setDepartmentId] = React.useState("");
  const [leaveTypeId, setLeaveTypeId] = React.useState("");
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [viewId, setViewId] = React.useState<string | null>(null);
  const [review, setReview] = React.useState<{
    mode: ReviewMode;
    request: LeaveRequestOutput;
  } | null>(null);

  React.useEffect(() => setPage(1), [departmentId, leaveTypeId, startDate, endDate]);

  const load = React.useCallback(
    (signal: AbortSignal) =>
      api.leave.inbox(
        {
          departmentId: departmentId || undefined,
          leaveTypeId: leaveTypeId || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          page,
          pageSize: PAGE_SIZE,
        },
        signal,
      ),
    [departmentId, leaveTypeId, startDate, endDate, page],
  );
  const { state, reload } = useApiList(load, t("leave.inboxLoadFailed"));

  /** After a decision the row leaves the inbox; step back a page when it was the last one. */
  const changed = React.useCallback(() => {
    if (state.kind === "ok" && state.items.length === 1 && page > 1) setPage(page - 1);
    else reload();
  }, [state, page, reload]);

  async function submitReview(note: string) {
    if (!review) return;
    const { mode, request } = review;
    if (mode === "approve") await api.leave.approveRequest(request.id, { note: note || undefined });
    else await api.leave.rejectRequest(request.id, { note });
    toast.success(mode === "approve" ? t("leave.approved") : t("leave.rejected"));
    changed();
  }

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader title={t("nav.leaveInbox")} description={t("leave.inboxDescription")} />
      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            <div className="flex flex-col gap-2">
              <Label htmlFor="li-dept">{t("employees.department")}</Label>
              <NativeSelect
                id="li-dept"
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
              <Label htmlFor="li-type">{t("leave.type")}</Label>
              <NativeSelect
                id="li-type"
                value={leaveTypeId}
                onChange={(e) => setLeaveTypeId(e.target.value)}
              >
                <NativeSelectOption value="">{t("leave.allTypes")}</NativeSelectOption>
                {types.map((lt) => (
                  <NativeSelectOption key={lt.id} value={lt.id}>
                    {lt.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="li-from">{t("common.from")}</Label>
              <Input
                id="li-from"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="li-to">{t("common.to")}</Label>
              <Input
                id="li-to"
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
            <EmptyState title={t("leave.inboxEmptyTitle")} message={t("leave.inboxEmpty")} />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("leave.employee")}</TableHead>
                    <TableHead>{t("leave.type")}</TableHead>
                    <TableHead>{t("leave.dates")}</TableHead>
                    <TableHead>{t("leave.reason")}</TableHead>
                    <TableHead>{t("attendance.time", { zone: fmt.zone })}</TableHead>
                    <TableHead className="text-right">{t("common.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((r) => (
                    <TableRow key={r.id} className="align-top">
                      <TableCell>
                        <EmployeeCell name={r.employeeName} number={r.employeeNumber} />
                      </TableCell>
                      <TableCell>{r.leaveTypeName}</TableCell>
                      <TableCell>
                        <LeaveRange request={r} />
                      </TableCell>
                      <TableCell className="max-w-xs whitespace-normal">
                        <span className="line-clamp-2">{r.reason || "—"}</span>
                        {r.hasAttachment ? (
                          <span className="text-caption text-text-muted inline-flex items-center gap-1">
                            <PaperclipIcon aria-hidden className="size-3" />
                            {t("leave.attachment")}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="tabular-nums">{fmt.dateTime(r.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t("leave.view", { name: r.employeeName })}
                            onClick={() => setViewId(r.id)}
                          >
                            <EyeIcon aria-hidden />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            aria-label={t("leave.approve")}
                            onClick={() => setReview({ mode: "approve", request: r })}
                          >
                            <CheckIcon aria-hidden />
                          </Button>
                          <Button
                            variant="destructive"
                            size="icon"
                            aria-label={t("leave.reject")}
                            onClick={() => setReview({ mode: "reject", request: r })}
                          >
                            <XIcon aria-hidden />
                          </Button>
                        </div>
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
      <LeaveRequestDialog requestId={viewId} onClose={() => setViewId(null)} onChanged={changed} />
      <ReviewDialog
        mode={review?.mode ?? "approve"}
        open={review !== null}
        onOpenChange={(o) => !o && setReview(null)}
        title={
          review
            ? t(review.mode === "approve" ? "leave.approveTitle" : "leave.rejectTitle", {
                name: review.request.employeeName,
              })
            : ""
        }
        description={
          review
            ? `${review.request.leaveTypeName} · ${fmt.date(review.request.startDate)} – ${fmt.date(review.request.endDate)}`
            : undefined
        }
        onSubmit={submitReview}
      />
    </>
  );
}
