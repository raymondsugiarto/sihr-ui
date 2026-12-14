"use client";

import * as React from "react";
import { BanIcon, CheckIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@hr/core/i18n";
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
import { useApiResource } from "@hr/ui/hooks/use-api";
import { ReviewDialog, type ReviewMode } from "@/components/review-dialog";
import { OvertimeSourceBadge, OvertimeStatusBadge } from "@/components/status-badges";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";
import { formatHm, overtimeCancelNoteRequired, timeRange } from "@/lib/overtime";

interface OvertimeRequestDialogProps {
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

/**
 * Overtime request detail with the decision actions. Approve / reject show when the backend says
 * `canDecide`, cancel when it says `canCancel`; the backend re-checks the rules on approval and
 * its 422 message is shown inside the note dialog.
 */
export function OvertimeRequestDialog({
  requestId,
  onClose,
  onChanged,
}: OvertimeRequestDialogProps) {
  const { t } = useI18n();
  const fmt = useFormat();
  const [review, setReview] = React.useState<ReviewMode | null>(null);

  const load = React.useCallback(
    (signal: AbortSignal) =>
      requestId ? api.overtime.getRequest(requestId, signal) : new Promise<never>(() => undefined),
    [requestId],
  );
  const { state, reload } = useApiResource(load, t("overtime.detailLoadFailed"));
  const request = state.kind === "ok" && requestId ? state.data : null;

  async function submitReview(note: string) {
    if (!request || !review) return;
    if (review === "approve")
      await api.overtime.approveRequest(request.id, { note: note || undefined });
    else if (review === "reject") await api.overtime.rejectRequest(request.id, { note });
    else await api.overtime.cancelRequest(request.id, { note: note || undefined });
    toast.success(
      review === "approve"
        ? t("overtime.approved")
        : review === "reject"
          ? t("overtime.rejected")
          : t("overtime.cancelled"),
    );
    onChanged();
    reload();
  }

  const name = request?.employeeName ?? "";
  const noteRequired = request ? overtimeCancelNoteRequired(request) : false;

  return (
    <>
      <Dialog open={requestId !== null} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("overtime.detailTitle", { name })}</DialogTitle>
            <DialogDescription>
              {request ? request.employeeNumber : t("common.loading")}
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
                  <OvertimeStatusBadge status={request.status} />
                </Field>
                <Field label={t("overtime.source")}>
                  <OvertimeSourceBadge source={request.source} />
                </Field>
                <Field label={t("overtime.workDate")}>
                  <span className="tabular-nums">{fmt.date(request.workDate, "long")}</span>
                </Field>
                <Field label={t("overtime.timeRange")}>
                  <span className="tabular-nums">{timeRange(request, t("overtime.nextDay"))}</span>
                </Field>
                <Field label={t("overtime.requested")}>
                  <span className="tabular-nums">{formatHm(request.minutes)}</span>
                </Field>
                <Field label={t("overtime.paid")}>
                  <span className="tabular-nums">{formatHm(request.paidMinutes)}</span>
                  <span className="text-caption text-text-muted block">
                    {t("overtime.paidHint")}
                  </span>
                </Field>
                <Field label={t("overtime.verified")}>
                  {request.source === "claim" && request.verifiedMinutes !== null ? (
                    <span className="tabular-nums">{formatHm(request.verifiedMinutes)}</span>
                  ) : (
                    <span className="text-text-muted">
                      {request.source === "claim" ? "—" : t("overtime.notVerified")}
                    </span>
                  )}
                </Field>
                <Field label={t("overtime.submittedOn")}>
                  <span className="tabular-nums">{fmt.dateTime(request.createdAt)}</span>
                </Field>
                <div className="sm:col-span-2">
                  <Field label={t("overtime.reason")}>
                    <span className="whitespace-pre-wrap">{request.reason || "—"}</span>
                  </Field>
                </div>
                {request.reviewNote ? (
                  <Field label={t("overtime.decisionNote")}>
                    <span className="whitespace-pre-wrap">{request.reviewNote}</span>
                    {request.reviewedAt ? (
                      <span className="text-caption text-text-muted block tabular-nums">
                        {fmt.dateTime(request.reviewedAt)}
                      </span>
                    ) : null}
                  </Field>
                ) : null}
                {request.cancelNote ? (
                  <Field label={t("overtime.cancelNote")}>
                    <span className="whitespace-pre-wrap">{request.cancelNote}</span>
                    {request.cancelledAt ? (
                      <span className="text-caption text-text-muted block tabular-nums">
                        {fmt.dateTime(request.cancelledAt)}
                      </span>
                    ) : null}
                  </Field>
                ) : null}
              </dl>

              {request.canDecide || request.canCancel ? (
                <DialogFooter>
                  {request.canCancel ? (
                    <Button variant="outline" onClick={() => setReview("cancel")}>
                      <BanIcon aria-hidden /> {t("overtime.cancel")}
                    </Button>
                  ) : null}
                  {request.canDecide ? (
                    <>
                      <Button variant="destructive" onClick={() => setReview("reject")}>
                        <XIcon aria-hidden /> {t("overtime.reject")}
                      </Button>
                      <Button onClick={() => setReview("approve")}>
                        <CheckIcon aria-hidden /> {t("overtime.approve")}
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
                  ? "overtime.approveTitle"
                  : review === "reject"
                    ? "overtime.rejectTitle"
                    : "overtime.cancelTitle",
                { name },
              )
            : ""
        }
        description={
          request
            ? `${fmt.date(request.workDate)} · ${timeRange(request, t("overtime.nextDay"))}`
            : undefined
        }
        noteRequired={review === "cancel" ? noteRequired : undefined}
        noteLabel={
          review === "cancel"
            ? noteRequired
              ? t("overtime.cancelReasonRequired")
              : t("overtime.cancelReasonOptional")
            : undefined
        }
        confirmLabel={review === "cancel" ? t("overtime.cancelConfirm") : undefined}
        onSubmit={submitReview}
      />
    </>
  );
}
