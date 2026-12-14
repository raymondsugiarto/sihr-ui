"use client";

import * as React from "react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent } from "@hr/ui/components/card";
import { PageHeader } from "@hr/ui/components/page-header";
import { PaginationBar } from "@hr/ui/components/pagination-bar";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { Tabs, TabsList, TabsTrigger } from "@hr/ui/components/tabs";
import { useApiList } from "@hr/ui/hooks/use-api";
import {
  NotificationItem,
  useOpenNotification,
} from "@/components/notifications/notification-item";
import { api } from "@/lib/api";
import { emitNotificationsChanged } from "@/lib/notifications";

const PAGE_SIZE = 20;
type Filter = "all" | "unread";

/** PRD 3.7 full notification list: All / Unread filter, pagination, mark read, mark all read. */
export function NotificationsView() {
  const t = useT();
  const [filter, setFilter] = React.useState<Filter>("all");
  const [page, setPage] = React.useState(1);
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(
    (signal: AbortSignal) =>
      api.notifications.list(
        { unreadOnly: filter === "unread" ? true : undefined, page, pageSize: PAGE_SIZE },
        signal,
      ),
    [filter, page],
  );
  const { state, reload } = useApiList(load, t("notifications.loadFailed"));
  const open = useOpenNotification();

  function changeFilter(next: Filter) {
    setFilter(next);
    setPage(1);
  }

  async function markAll() {
    setBusy(true);
    try {
      await api.notifications.markAllRead();
      toast.success(t("notifications.markedAllRead"));
      emitNotificationsChanged();
      reload();
    } catch (err) {
      toast.error(errorMessage(err, t("notifications.markAllFailed")));
    } finally {
      setBusy(false);
    }
  }

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={t("notifications.title")}
        description={t("notifications.description")}
        actions={
          <Button variant="outline" className="h-10" disabled={busy} onClick={() => void markAll()}>
            {t("notifications.markAllRead")}
          </Button>
        }
      />
      <Card>
        <CardContent className="space-y-4">
          <Tabs value={filter} onValueChange={(v) => changeFilter(v as Filter)}>
            <TabsList aria-label={t("notifications.filter")}>
              <TabsTrigger value="all">{t("notifications.filterAll")}</TabsTrigger>
              <TabsTrigger value="unread">{t("notifications.filterUnread")}</TabsTrigger>
            </TabsList>
          </Tabs>
          {state.kind === "loading" ? (
            <LoadingState rows={6} />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.items.length === 0 ? (
            <EmptyState
              message={
                filter === "unread" ? t("notifications.emptyUnread") : t("notifications.empty")
              }
            />
          ) : (
            <>
              <ul className="flex flex-col divide-y">
                {state.items.map((n) => (
                  <li key={n.id}>
                    <NotificationItem notification={n} onOpen={(x) => void open(x).then(reload)} />
                  </li>
                ))}
              </ul>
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
    </>
  );
}
