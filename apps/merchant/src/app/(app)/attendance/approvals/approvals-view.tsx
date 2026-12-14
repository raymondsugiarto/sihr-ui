"use client";

import * as React from "react";
import Link from "next/link";
import { CheckIcon, MapIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import type { EventOutput } from "@hr/api/merchant";
import { formatDistance } from "@hr/core/format";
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
import { EventFlags } from "@/components/event-flags";
import { ReviewDialog, type ReviewMode } from "@/components/review-dialog";
import { useFormat } from "@/components/tenant-provider";
import { useMasterData } from "@/hooks/use-master-data";
import { api } from "@/lib/api";

/** FR-3.4 approval inbox: pending out-of-range / offline / low-accuracy clock events. */
export function ApprovalsView() {
  const t = useT();
  const fmt = useFormat();
  const { departments } = useMasterData();
  const [departmentId, setDepartmentId] = React.useState("");
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [review, setReview] = React.useState<{ mode: ReviewMode; event: EventOutput } | null>(null);

  React.useEffect(() => setPage(1), [departmentId, startDate, endDate]);

  const load = React.useCallback(
    (signal: AbortSignal) =>
      api.attendance.listEvents(
        {
          status: "pending",
          departmentId: departmentId || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          page,
          pageSize: 20,
        },
        signal,
      ),
    [departmentId, startDate, endDate, page],
  );
  const { state, reload } = useApiList(load, t("approvals.loadFailed"));

  async function submitReview(note: string) {
    if (!review) return;
    const { mode, event } = review;
    if (mode === "approve")
      await api.attendance.approveEvent(event.id, { note: note || undefined });
    else await api.attendance.rejectEvent(event.id, { note });
    toast.success(mode === "approve" ? t("approvals.approved") : t("approvals.rejected"));
    if (state.kind === "ok" && state.items.length === 1 && page > 1) setPage(page - 1);
    else reload();
  }

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader title={t("nav.approvals")} description={t("approvals.description")} />
      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex flex-col gap-2">
              <Label htmlFor="ap-dept">{t("employees.department")}</Label>
              <NativeSelect
                id="ap-dept"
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
              <Label htmlFor="ap-from">{t("common.from")}</Label>
              <Input
                id="ap-from"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="ap-to">{t("common.to")}</Label>
              <Input
                id="ap-to"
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
            <EmptyState title={t("approvals.emptyTitle")} message={t("approvals.empty")} />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("attendance.employee")}</TableHead>
                    <TableHead>{t("attendance.event")}</TableHead>
                    <TableHead>{t("attendance.time", { zone: fmt.zone })}</TableHead>
                    <TableHead>{t("attendance.distance")}</TableHead>
                    <TableHead>{t("attendance.flags")}</TableHead>
                    <TableHead>{t("attendance.reason")}</TableHead>
                    <TableHead className="text-right">{t("common.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((ev) => (
                    <TableRow key={ev.id} className="align-top">
                      <TableCell className="font-medium">
                        {ev.employeeName ?? ev.employeeId.slice(0, 8)}
                      </TableCell>
                      <TableCell>
                        <div>{t(`eventType.${ev.eventType}`)}</div>
                        <div className="text-caption text-text-muted">{fmt.date(ev.workDate)}</div>
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {fmt.dateTime(ev.occurredAt)}
                        {ev.isOffline ? (
                          <div className="text-caption text-text-muted">
                            {t("attendance.receivedAt", {
                              time: fmt.dateTime(ev.serverReceivedAt),
                            })}
                          </div>
                        ) : null}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {formatDistance(ev.distanceMeters)}
                        {ev.workLocation ? (
                          <div className="text-caption text-text-muted">
                            {t("attendance.fromLocation", {
                              name: ev.workLocation.name,
                              radius: formatDistance(ev.workLocation.radiusMeters),
                            })}
                          </div>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        <EventFlags flags={ev.flags} />
                      </TableCell>
                      <TableCell className="max-w-xs whitespace-normal">
                        {ev.reason || "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t("attendance.viewOnMap")}
                            nativeButton={false}
                            render={<Link href={`/attendance/events/${ev.id}`} />}
                          >
                            <MapIcon aria-hidden />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            aria-label={t("review.approve")}
                            onClick={() => setReview({ mode: "approve", event: ev })}
                          >
                            <CheckIcon aria-hidden />
                          </Button>
                          <Button
                            variant="destructive"
                            size="icon"
                            aria-label={t("review.reject")}
                            onClick={() => setReview({ mode: "reject", event: ev })}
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
      <ReviewDialog
        mode={review?.mode ?? "approve"}
        open={review !== null}
        onOpenChange={(o) => !o && setReview(null)}
        title={
          review
            ? t(review.mode === "approve" ? "approvals.approveTitle" : "approvals.rejectTitle", {
                name: review.event.employeeName ?? "",
              })
            : ""
        }
        description={
          review
            ? `${t(`eventType.${review.event.eventType}`)} · ${fmt.dateTime(review.event.occurredAt)}`
            : undefined
        }
        onSubmit={submitReview}
      />
    </>
  );
}
