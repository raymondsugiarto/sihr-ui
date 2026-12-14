/** module/notification (web side): in-app notification center (PRD 3.7). */
import { seg, unwrap, type ApiClient } from "../core/client";
import type { ListOutput, PaginationInput } from "../core/types";

export type NotificationType =
  | "account.invite"
  | "account.password_reset"
  | "attendance.pending_approval"
  | "attendance.reviewed"
  | "attendance.correction_submitted"
  | "attendance.correction_reviewed"
  | "roster.published"
  | "roster.changed"
  | "leave.submitted"
  | "leave.reviewed"
  | "leave.cancelled"
  | "overtime.submitted"
  | "overtime.reviewed"
  | "overtime.cancelled";

export const NOTIFICATION_TYPES: readonly NotificationType[] = [
  "account.invite",
  "account.password_reset",
  "attendance.pending_approval",
  "attendance.reviewed",
  "attendance.correction_submitted",
  "attendance.correction_reviewed",
  "roster.published",
  "roster.changed",
  "leave.submitted",
  "leave.reviewed",
  "leave.cancelled",
  "overtime.submitted",
  "overtime.reviewed",
  "overtime.cancelled",
];

/** GET /notifications (newest first). */
export interface ListNotificationsInput extends PaginationInput {
  unreadOnly?: boolean;
}

export interface NotificationData {
  /** the related record id */
  id?: string;
  employeeId?: string;
}

export interface NotificationOutput {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  data: NotificationData;
  /** null while unread */
  readAt: string | null;
  createdAt: string;
}

export interface UnreadCountOutput {
  count: number;
}

export interface ReadAllNotificationsOutput {
  updated: number;
}

export function createNotificationApi(c: ApiClient) {
  return {
    async list(
      input: ListNotificationsInput = {},
      signal?: AbortSignal,
    ): Promise<ListOutput<NotificationOutput>> {
      return unwrap(
        await c.get<ListOutput<NotificationOutput>>("/notifications", {
          query: { ...input },
          signal,
        }),
      );
    },
    async unreadCount(signal?: AbortSignal): Promise<UnreadCountOutput> {
      return unwrap(await c.get<UnreadCountOutput>("/notifications/unread-count", { signal }));
    },
    async markRead(id: string): Promise<NotificationOutput> {
      return unwrap(await c.post<NotificationOutput>(`/notifications/${seg(id)}/read`));
    },
    async markAllRead(): Promise<ReadAllNotificationsOutput> {
      return unwrap(await c.post<ReadAllNotificationsOutput>("/notifications/read-all"));
    },
  };
}
