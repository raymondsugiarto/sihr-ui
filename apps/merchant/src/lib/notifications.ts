import type { NotificationOutput, NotificationType, TenantRole } from "@hr/api/merchant";

/** Unread badge text: capped at "99+". */
export function badgeLabel(count: number): string {
  return count > 99 ? "99+" : String(count);
}

/**
 * Where a notification leads (PRD 3.7). Routes are app paths for next/link / router (the basePath
 * is added by Next). `null` = nothing to open (account mails). Managers have no roster planner,
 * so roster notices open their team roster.
 */
export function notificationHref(type: NotificationType, role?: TenantRole | null): string | null {
  switch (type) {
    case "leave.submitted":
      return "/leave/inbox";
    case "leave.reviewed":
    case "leave.cancelled":
      return "/leave/requests";
    case "overtime.submitted":
      return "/overtime/inbox";
    case "overtime.reviewed":
    case "overtime.cancelled":
      return "/overtime/requests";
    case "attendance.pending_approval":
    case "attendance.correction_submitted":
      return "/approvals";
    case "attendance.reviewed":
    case "attendance.correction_reviewed":
      return "/attendance/daily";
    case "roster.published":
    case "roster.changed":
      return role === "manager" ? "/roster/team" : "/roster";
    default:
      return null;
  }
}

export function isUnread(n: Pick<NotificationOutput, "readAt">): boolean {
  return n.readAt === null;
}

const EVENT = "hr:notifications-changed";

/** Tells the bell (and the page) that read state changed so they refetch the count. */
export function emitNotificationsChanged(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
}

export function onNotificationsChanged(listener: () => void): () => void {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
