"use client";

import * as React from "react";
import { BanIcon, CheckIcon, DownloadIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage, saveDownload } from "@hr/api/core";
import type { LeaveBalanceOutput, LeaveRequestOutput } from "@hr/api/merchant";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Button } from "@hr/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@hr/ui/components/dialog";
import { ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { useAuth } from "@/components/auth-provider";
import { ReviewDialog, type ReviewMode } from "@/components/review-dialog";
import { LeaveStatusBadge } from "@/components/status-badges";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";
import {
  canCancelRequest,
  canDecideRequest,
  cancelNoteRequired,
  formatUnits,
  requestYear,
} from "@/lib/leave";
import { LeaveRange, useDaysLabel } from "./leave-parts";

interface LeaveRequestDialogProps {
  /** Request to show; null closes the dialog. */
  requestId: string | null;
  onClose: () => void;
  /** A decision or cancellation succeeded: the parent reloads its list. */
  onChanged: () => void;
}

function Field({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-caption text-text-muted">{label}</dt>
      <dd className="text-body">{children}</dd>
    </div>
  );
}

/** Employee balance for the request's type and year (null while unknown / not tracked). */
function useBalance(request: LeaveRequestOutput | null) {
  const [balance, setBalance] = React.useState<LeaveBalanceOutput | null>(null);
  const id = request?.id;
  React.useEffect(() => {
    setBalance(null);
    if (!request) return;
    const ctrl = new AbortController();
    api.leave
      .listBalances(
        {
          employeeId: request.employeeId,
          leaveTypeId: request.leaveTypeId,
          year: requestYear(request),
          pageSize: 1,
        },
        ctrl.signal,
      )
      .then((res) => !ctrl.signal.aborted && setBalance(res.items[0] ?? null))
      .catch(() => undefined);
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return balance;
}

/** Leave request detail with per-day breakdown, attachment, balance and the decision actions. */
export function LeaveRequestDialog({ requestId, onClose, onChanged }: LeaveRequestDialogProps) {
  const { t } = useI18n();
  const fmt = useFormat();
  const { user } = useAuth();
  const daysLabel = useDaysLabel();
  const [review, setReview] = React.useState<ReviewMode | null>(null);

  const load = React.useCallback(
    (signal: AbortSignal) =>
      requestId ? api.leave.getRequest(requestId, signal) : new Promise<never>(() => undefined),
    [requestId],
  );
  const { state, reload } = useApiResource(load, t("leave.detailLoadFailed"));
  const request = state.kind === "ok" && requestId ? state.data : null;
  const balance = useBalance(request);

  async function download(r: LeaveRequestOutput) {
    try {
      saveDownload(await api.leave.downloadAttachment(r.id), r.attachmentName || "attachment");
    } catch (err) {
      toast.error(errorMessage(err, t("leave.downloadFailed")));
    }
  }

  async function submitReview(note: string) {
    if (!request || !review) return;
    if (review === "approve")
      await api.leave.approveRequest(request.id, { note: note || undefined });
    else if (review === "reject") await api.leave.rejectRequest(request.id, { note });
    else await api.leave.cancelRequest(request.id, { note: note || undefined });
    toast.success(
      review === "approve"
        ? t("leave.approved")
        : review === "reject"
          ? t("leave.rejected")
          : t("leave.cancelled"),
    );
    onChanged();
    reload();
  }

  const today = fmt.today();
  const canCancel = request ? canCancelRequest(user?.role, request, today) : false;
  const canDecide = request ? canDecideRequest(request) : false;
  const name = request?.employeeName ?? "";

  return (
    <>
      <Dialog open={requestId !== null} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("leave.detailTitle", { name })}</DialogTitle>
            <DialogDescription>
              {request
                ? `${request.leaveTypeName} · ${request.employeeNumber}`
                : t("common.loading")}
            </DialogDescription>
          </DialogHeader>
          {state.kind === "loading" ? (
            <LoadingState rows={4} />
          ) : state.kind === "forbidden" ? (
            <ForbiddenState message={state.message} />
          ) : state.kind === "error" || state.kind === "notFound" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : request ? (
            <div className="space-y-4">
              <dl className="grid gap-4 sm:grid-cols-2">
                <Field label={t("common.status")}>
                  <LeaveStatusBadge status={request.status} />
                </Field>
                <Field label={t("leave.type")}>
                  <span className="flex flex-wrap items-center gap-2">
                    {request.leaveTypeName}
                    <Badge variant="outline">
                      {request.isPaid ? t("leave.paid") : t("leave.unpaid")}
                    </Badge>
                  </span>
                </Field>
                <Field label={t("leave.dates")}>
                  <LeaveRange request={request} />
                </Field>
                <Field label={t("leave.balance", { year: requestYear(request) })}>
                  {balance ? (
                    <span className="tabular-nums">
                      {t("leave.balanceLine", {
                        remaining: formatUnits(balance.remaining),
                        entitlement: formatUnits(balance.entitlement),
                        used: formatUnits(balance.used),
                        pending: formatUnits(balance.pending),
                      })}
                    </span>
                  ) : (
                    <span className="text-text-muted">{t("leave.balanceNone")}</span>
                  )}
                </Field>
                <Field label={t("leave.reason")}>
                  <span className="whitespace-pre-wrap">{request.reason || "—"}</span>
                </Field>
                <Field label={t("leave.attachment")}>
                  {request.hasAttachment ? (
                    <Button variant="outline" size="sm" onClick={() => void download(request)}>
                      <DownloadIcon aria-hidden /> {request.attachmentName || t("leave.download")}
                    </Button>
                  ) : (
                    <span className="text-text-muted">{t("leave.noAttachment")}</span>
                  )}
                </Field>
                <Field label={t("leave.submittedOn")}>
                  <span className="tabular-nums">{fmt.dateTime(request.createdAt)}</span>
                </Field>
                {request.reviewNote ? (
                  <Field label={t("leave.reviewedBy")}>
                    <span className="whitespace-pre-wrap">{request.reviewNote}</span>
                    {request.reviewedAt ? (
                      <span className="text-caption text-text-muted block tabular-nums">
                        {fmt.dateTime(request.reviewedAt)}
                      </span>
                    ) : null}
                  </Field>
                ) : null}
                {request.cancelNote ? (
                  <Field label={t("leave.cancelNote")}>
                    <span className="whitespace-pre-wrap">{request.cancelNote}</span>
                    {request.cancelledAt ? (
                      <span className="text-caption text-text-muted block tabular-nums">
                        {fmt.dateTime(request.cancelledAt)}
                      </span>
                    ) : null}
                  </Field>
                ) : null}
              </dl>

              <div className="space-y-2">
                <h3 className="text-sm font-medium">{t("leave.breakdown")}</h3>
                {request.breakdown && request.breakdown.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("common.date")}</TableHead>
                        <TableHead className="text-right">{t("leave.days")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {request.breakdown.map((d) => (
                        <TableRow key={d.date}>
                          <TableCell className="tabular-nums">{fmt.date(d.date, "long")}</TableCell>
                          <TableCell className="text-right tabular-nums">
                            {daysLabel(d.units)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-small text-text-muted">{t("leave.breakdownEmpty")}</p>
                )}
                <p className="text-caption text-text-muted">{t("leave.breakdownHint")}</p>
              </div>

              {canDecide || canCancel ? (
                <DialogFooter>
                  {canCancel ? (
                    <Button variant="outline" onClick={() => setReview("cancel")}>
                      <BanIcon aria-hidden /> {t("leave.cancel")}
                    </Button>
                  ) : null}
                  {canDecide ? (
                    <>
                      <Button variant="destructive" onClick={() => setReview("reject")}>
                        <XIcon aria-hidden /> {t("leave.reject")}
                      </Button>
                      <Button onClick={() => setReview("approve")}>
                        <CheckIcon aria-hidden /> {t("leave.approve")}
                      </Button>
                    </>
                  ) : null}
                </DialogFooter>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
      <ReviewDialog
        mode={review ?? "approve"}
        open={review !== null}
        onOpenChange={(o) => !o && setReview(null)}
        title={
          review
            ? t(
                review === "approve"
                  ? "leave.approveTitle"
                  : review === "reject"
                    ? "leave.rejectTitle"
                    : "leave.cancelTitle",
                { name },
              )
            : ""
        }
        description={
          request
            ? `${request.leaveTypeName} · ${fmt.date(request.startDate)} – ${fmt.date(request.endDate)}`
            : undefined
        }
        noteRequired={
          review === "cancel" ? cancelNoteRequired(request ?? { status: "pending" }) : undefined
        }
        noteLabel={
          review === "cancel"
            ? cancelNoteRequired(request ?? { status: "pending" })
              ? t("leave.cancelReasonRequired")
              : t("leave.cancelReasonOptional")
            : undefined
        }
        confirmLabel={review === "cancel" ? t("leave.cancelConfirm") : undefined}
        onSubmit={submitReview}
      />
    </>
  );
}
