"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { formatDistance } from "@hr/core/format";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { PageHeader } from "@hr/ui/components/page-header";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { EventFlags } from "@/components/event-flags";
import { EventPhoto } from "@/components/event-photo";
import { EventLocationMap } from "@/components/map";
import { ReviewDialog, type ReviewMode } from "@/components/review-dialog";
import { EventStatusBadge } from "@/components/status-badges";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4">
      <dt className="text-small text-text-muted">{label}</dt>
      <dd className="text-body sm:text-right">{children}</dd>
    </div>
  );
}

/** FR-3.9: clock event with a map of the clock location vs. the geofence. */
export function EventDetailView() {
  const t = useT();
  const fmt = useFormat();
  const { id } = useParams<{ id: string }>();
  const load = React.useCallback(
    (signal: AbortSignal) => api.attendance.getEvent(id, signal),
    [id],
  );
  const { state, reload } = useApiResource(load, t("approvals.loadFailed"));
  const [review, setReview] = React.useState<ReviewMode | null>(null);

  if (state.kind === "loading") return <LoadingState rows={8} />;
  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;
  if (state.kind === "notFound") return <EmptyState title={t("attendance.eventNotFound")} />;
  if (state.kind === "error") return <ErrorState message={state.message} onRetry={reload} />;
  const ev = state.data;

  async function submit(note: string) {
    if (review === "approve") await api.attendance.approveEvent(ev.id, { note: note || undefined });
    else await api.attendance.rejectEvent(ev.id, { note });
    toast.success(review === "approve" ? t("approvals.approved") : t("approvals.rejected"));
    reload();
  }

  const point =
    ev.latitude !== null && ev.longitude !== null
      ? { lat: ev.latitude, lng: ev.longitude, accuracyMeters: ev.accuracyMeters }
      : null;
  const fence = ev.workLocation
    ? {
        lat: ev.workLocation.latitude,
        lng: ev.workLocation.longitude,
        radiusMeters: ev.workLocation.radiusMeters,
      }
    : null;

  return (
    <>
      <PageHeader
        title={`${t(`eventType.${ev.eventType}`)} · ${ev.employeeName ?? ""}`}
        description={fmt.dateTime(ev.occurredAt)}
        actions={
          <>
            <Button
              nativeButton={false}
              variant="outline"
              render={<Link href="/attendance/approvals" />}
            >
              {t("nav.approvals")}
            </Button>
            {ev.status === "pending" ? (
              <>
                <Button onClick={() => setReview("approve")}>
                  <CheckIcon aria-hidden /> {t("review.approve")}
                </Button>
                <Button variant="destructive" onClick={() => setReview("reject")}>
                  <XIcon aria-hidden /> {t("review.reject")}
                </Button>
              </>
            ) : null}
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>{t("attendance.mapTitle")}</CardTitle>
            <CardDescription>{t("attendance.mapLegend")}</CardDescription>
          </CardHeader>
          <CardContent>
            {point || fence ? (
              <EventLocationMap point={point} fence={fence} inRange={ev.inRange} />
            ) : (
              <EmptyState message={t("attendance.noCoordinates")} />
            )}
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t("attendance.details")}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-3">
              <Row label={t("common.status")}>
                <EventStatusBadge status={ev.status} />
              </Row>
              <Row label={t("attendance.workDate")}>{fmt.date(ev.workDate, "long")}</Row>
              <Row label={t("attendance.time", { zone: fmt.zone })}>
                {fmt.dateTime(ev.occurredAt)}
              </Row>
              {ev.isOffline ? (
                <Row label={t("attendance.serverReceived")}>
                  {fmt.dateTime(ev.serverReceivedAt)}
                </Row>
              ) : null}
              <Row label={t("attendance.inRange")}>
                {ev.inRange ? t("common.yes") : t("common.no")}
              </Row>
              <Row label={t("attendance.distance")}>{formatDistance(ev.distanceMeters)}</Row>
              <Row label={t("attendance.accuracy")}>{formatDistance(ev.accuracyMeters)}</Row>
              <Row label={t("attendance.location")}>
                {ev.workLocation
                  ? `${ev.workLocation.name} (${formatDistance(ev.workLocation.radiusMeters)})`
                  : "—"}
              </Row>
              <Row label={t("attendance.coordinates")}>
                {point ? (
                  <span className="text-caption font-mono">
                    {point.lat.toFixed(6)}, {point.lng.toFixed(6)}
                  </span>
                ) : (
                  "—"
                )}
              </Row>
              <Row label={t("attendance.source")}>{ev.source}</Row>
              <Row label={t("attendance.flags")}>
                <EventFlags flags={ev.flags} />
              </Row>
              <Row label={t("attendance.reason")}>{ev.reason || "—"}</Row>
              <Row label={t("attendance.photo")}>
                <EventPhoto eventId={ev.id} hasPhoto={ev.hasPhoto} />
              </Row>
              {ev.reviewedAt ? (
                <>
                  <Row label={t("attendance.reviewedAt")}>{fmt.dateTime(ev.reviewedAt)}</Row>
                  <Row label={t("attendance.reviewNote")}>{ev.reviewNote || "—"}</Row>
                </>
              ) : null}
              {ev.autoApproved ? (
                <Row label={t("attendance.autoApproved")}>{t("common.yes")}</Row>
              ) : null}
            </dl>
          </CardContent>
        </Card>
      </div>
      <ReviewDialog
        mode={review ?? "approve"}
        open={review !== null}
        onOpenChange={(o) => !o && setReview(null)}
        title={t(review === "reject" ? "approvals.rejectTitle" : "approvals.approveTitle", {
          name: ev.employeeName ?? "",
        })}
        onSubmit={submit}
      />
    </>
  );
}
