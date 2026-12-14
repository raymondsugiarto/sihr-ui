"use client";

import * as React from "react";
import { api } from "@/lib/api";
import { onNotificationsChanged } from "@/lib/notifications";

export const UNREAD_POLL_MS = 60_000;

/**
 * Unread notification count: polled every 60 s while the tab is visible, refetched when the tab
 * becomes visible / the window gains focus and when read state changes elsewhere.
 */
export function useUnreadCount() {
  const [count, setCount] = React.useState(0);

  const refresh = React.useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await api.notifications.unreadCount(signal);
      if (!signal?.aborted) setCount(res.count);
    } catch {
      // keep the last known count; the next tick retries
    }
  }, []);

  React.useEffect(() => {
    const ctrl = new AbortController();
    const visible = () => document.visibilityState === "visible";
    const tick = () => {
      if (visible()) void refresh(ctrl.signal);
    };
    tick();
    const timer = window.setInterval(tick, UNREAD_POLL_MS);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("focus", tick);
    const off = onNotificationsChanged(tick);
    return () => {
      ctrl.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("focus", tick);
      off();
    };
  }, [refresh]);

  return { count, setCount, refresh };
}
