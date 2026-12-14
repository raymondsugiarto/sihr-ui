"use client";

import * as React from "react";
import { useT } from "@hr/core/i18n";
import { api } from "@/lib/api";

/** Proof photo of a clock event. The endpoint needs the bearer token, so it is fetched as a blob. */
export function EventPhoto({ eventId, hasPhoto }: { eventId: string; hasPhoto: boolean }) {
  const t = useT();
  const [state, setState] = React.useState<{ url: string | null; failed: boolean }>({
    url: null,
    failed: false,
  });

  React.useEffect(() => {
    setState({ url: null, failed: false });
    if (!hasPhoto) return;
    const ctrl = new AbortController();
    let objectUrl: string | null = null;
    api.attendance
      .eventPhoto(eventId, ctrl.signal)
      .then((f) => {
        objectUrl = URL.createObjectURL(f.blob);
        setState({ url: objectUrl, failed: false });
      })
      .catch(() => !ctrl.signal.aborted && setState({ url: null, failed: true }));
    return () => {
      ctrl.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [eventId, hasPhoto]);

  if (!hasPhoto) return <span>—</span>;
  if (state.failed) return <span>{t("attendance.photoFailed")}</span>;
  if (!state.url) return <span className="text-text-muted">…</span>;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a blob URL cannot go through next/image
    <img
      src={state.url}
      alt={t("attendance.photo")}
      className="max-h-64 w-auto max-w-full rounded-md border object-contain"
    />
  );
}
