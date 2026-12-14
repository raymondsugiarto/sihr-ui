"use client";

import * as React from "react";
import Link from "next/link";
import { BellIcon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import type { NotificationOutput } from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Popover, PopoverContent, PopoverTrigger } from "@hr/ui/components/popover";
import { EmptyState, ErrorState, LoadingState } from "@hr/ui/components/states";
import { useUnreadCount } from "@/hooks/use-unread-count";
import { api } from "@/lib/api";
import { badgeLabel, emitNotificationsChanged } from "@/lib/notifications";
import { NotificationItem, useOpenNotification } from "./notification-item";

const LATEST = 8;

type ListState =
  | { kind: "loading" }
  | { kind: "ok"; items: NotificationOutput[] }
  | { kind: "error"; message: string };

/** Header bell: unread badge (live region), latest notifications popover, mark all, view all. */
export function NotificationBell() {
  const t = useT();
  const { count, setCount, refresh } = useUnreadCount();
  const [open, setOpen] = React.useState(false);
  const [state, setState] = React.useState<ListState>({ kind: "loading" });
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(
    async (signal?: AbortSignal) => {
      try {
        const res = await api.notifications.list({ page: 1, pageSize: LATEST }, signal);
        if (!signal?.aborted) setState({ kind: "ok", items: res.items });
      } catch (err) {
        if (!signal?.aborted)
          setState({ kind: "error", message: errorMessage(err, t("notifications.loadFailed")) });
      }
    },
    [t],
  );

  React.useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    void load(ctrl.signal);
    return () => ctrl.abort();
  }, [open, load]);

  const openNotification = useOpenNotification(() => setOpen(false));

  async function markAll() {
    setBusy(true);
    try {
      await api.notifications.markAllRead();
      setCount(0);
      emitNotificationsChanged();
      await load();
      void refresh();
    } catch (err) {
      toast.error(errorMessage(err, t("notifications.markAllFailed")));
    } finally {
      setBusy(false);
    }
  }

  const label =
    count > 0
      ? t("notifications.bellUnread", { count: badgeLabel(count) })
      : t("notifications.bell");

  return (
    <>
      {/* Always rendered so assistive tech announces count changes. */}
      <span role="status" aria-live="polite" className="sr-only">
        {count > 0 ? t("notifications.unreadBadge", { count: badgeLabel(count) }) : ""}
      </span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button variant="ghost" size="icon" className="relative size-10" aria-label={label}>
              <BellIcon aria-hidden />
              {count > 0 ? (
                <span
                  data-testid="notification-badge"
                  aria-hidden
                  className="bg-danger text-caption absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full px-1 font-semibold text-white tabular-nums"
                >
                  {badgeLabel(count)}
                </span>
              ) : null}
            </Button>
          }
        />
        <PopoverContent align="end" className="w-96 max-w-[calc(100vw-1rem)] gap-0 p-0">
          <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
            <h2 className="text-body font-semibold">{t("notifications.title")}</h2>
            <Button
              variant="ghost"
              size="sm"
              className="h-9"
              disabled={busy || count === 0}
              onClick={() => void markAll()}
            >
              {t("notifications.markAllRead")}
            </Button>
          </div>
          <div className="max-h-96 overflow-y-auto p-1" aria-label={t("notifications.recent")}>
            {state.kind === "loading" ? (
              <LoadingState rows={3} className="p-2" />
            ) : state.kind === "error" ? (
              <ErrorState
                message={state.message}
                onRetry={() => void load()}
                className="border-0"
              />
            ) : state.items.length === 0 ? (
              <EmptyState message={t("notifications.empty")} className="border-0" />
            ) : (
              <ul className="flex flex-col">
                {state.items.map((n) => (
                  <li key={n.id}>
                    <NotificationItem notification={n} onOpen={(x) => void openNotification(x)} />
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="border-t p-1">
            <Button
              variant="ghost"
              className="h-10 w-full"
              nativeButton={false}
              render={<Link href="/notifications" onClick={() => setOpen(false)} />}
            >
              {t("notifications.viewAll")}
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </>
  );
}
