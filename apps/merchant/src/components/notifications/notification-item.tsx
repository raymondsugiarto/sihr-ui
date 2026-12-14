"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { NotificationOutput } from "@hr/api/merchant";
import { errorMessage } from "@hr/api/core";
import { useI18n } from "@hr/core/i18n";
import { formatRelativeTime } from "@hr/core/format";
import { cn } from "@hr/ui/lib/utils";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import { emitNotificationsChanged, isUnread, notificationHref } from "@/lib/notifications";

/**
 * Marks a notification read and opens its target. Navigation uses the router so the portal works
 * under its basePath. A failed mark-read never blocks navigation.
 */
export function useOpenNotification(onOpened?: (updated: NotificationOutput) => void) {
  const router = useRouter();
  const { t } = useI18n();
  const { user } = useAuth();
  return React.useCallback(
    async (n: NotificationOutput) => {
      let updated = n;
      if (isUnread(n)) {
        try {
          updated = await api.notifications.markRead(n.id);
          emitNotificationsChanged();
        } catch (err) {
          toast.error(errorMessage(err, t("notifications.markReadFailed")));
        }
      }
      onOpened?.(updated);
      const href = notificationHref(n.type, user?.role);
      if (href) router.push(href);
    },
    [router, t, user?.role, onOpened],
  );
}

interface NotificationItemProps {
  notification: NotificationOutput;
  onOpen: (n: NotificationOutput) => void;
  className?: string;
}

/** One row: unread dot, title, body and relative time. A single keyboard-operable button. */
export function NotificationItem({ notification: n, onOpen, className }: NotificationItemProps) {
  const { t, locale } = useI18n();
  const unread = isUnread(n);
  return (
    <button
      type="button"
      onClick={() => onOpen(n)}
      aria-label={t("notifications.open", { title: n.title })}
      className={cn(
        "hover:bg-muted focus-visible:ring-ring/50 flex min-h-11 w-full items-start gap-3 rounded-md px-3 py-2 text-left outline-none focus-visible:ring-3",
        unread && "bg-muted/40",
        className,
      )}
    >
      <span
        aria-hidden={!unread}
        className={cn(
          "mt-1.5 size-2 shrink-0 rounded-full",
          unread ? "bg-primary" : "bg-transparent",
        )}
      >
        {unread ? <span className="sr-only">{t("notifications.unread")}</span> : null}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn("text-body truncate", unread && "font-semibold")}>{n.title}</span>
        <span className="text-small text-text-muted line-clamp-2">{n.body}</span>
        <time dateTime={n.createdAt} className="text-caption text-text-muted">
          {formatRelativeTime(n.createdAt, locale)}
        </time>
      </span>
    </button>
  );
}
