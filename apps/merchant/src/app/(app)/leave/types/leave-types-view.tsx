"use client";

import * as React from "react";
import { PencilIcon, PlusIcon, SearchIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@hr/api/core";
import type { LeaveTypeOutput } from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent } from "@hr/ui/components/card";
import { ConfirmDialog } from "@hr/ui/components/confirm-dialog";
import { Input } from "@hr/ui/components/input";
import { PageHeader } from "@hr/ui/components/page-header";
import { PaginationBar } from "@hr/ui/components/pagination-bar";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { useApiList } from "@hr/ui/hooks/use-api";
import { useDebouncedValue } from "@hr/ui/hooks/use-debounced-value";
import { api } from "@/lib/api";
import { formatUnits } from "@/lib/leave";
import { LeaveTypeFormDialog } from "./leave-type-form-dialog";

const PAGE_SIZE = 20;

/** FR-5.1 leave types master (admin, HR). */
export function LeaveTypesView() {
  const t = useT();
  const [search, setSearch] = React.useState("");
  const debounced = useDebouncedValue(search.trim(), 300);
  const [page, setPage] = React.useState(1);
  const [editing, setEditing] = React.useState<LeaveTypeOutput | null>(null);
  const [formOpen, setFormOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState<LeaveTypeOutput | null>(null);

  React.useEffect(() => setPage(1), [debounced]);

  const load = React.useCallback(
    (signal: AbortSignal) =>
      api.leave.listTypes({ search: debounced || undefined, page, pageSize: PAGE_SIZE }, signal),
    [debounced, page],
  );
  const { state, reload } = useApiList(load, t("leave.types.loadFailed"));

  async function doDelete() {
    if (!deleting) return;
    try {
      await api.leave.removeType(deleting.id);
      toast.success(t("leave.types.deleted", { name: deleting.name }));
      if (state.kind === "ok" && state.items.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (err) {
      // 409: balances or requests already use the type (soft delete refused).
      toast.error(
        err instanceof ApiError && err.status === 409
          ? t("leave.types.deleteConflict", { name: deleting.name })
          : errorMessage(err, t("master.deleteFailed")),
      );
      throw err;
    }
  }

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={t("nav.leaveTypes")}
        description={t("leave.types.description")}
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <PlusIcon aria-hidden /> {t("leave.types.new")}
          </Button>
        }
      />
      <Card>
        <CardContent className="space-y-4">
          <div className="relative max-w-sm">
            <SearchIcon
              aria-hidden
              className="text-text-muted absolute top-1/2 left-3 size-4 -translate-y-1/2"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("leave.types.searchPlaceholder")}
              aria-label={t("leave.types.searchPlaceholder")}
              className="pl-9"
            />
          </div>
          {state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.items.length === 0 ? (
            <EmptyState message={t("leave.types.empty")} />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("master.code")}</TableHead>
                    <TableHead>{t("common.name")}</TableHead>
                    <TableHead>{t("leave.type")}</TableHead>
                    <TableHead className="text-right">{t("leave.types.quota")}</TableHead>
                    <TableHead>{t("leave.types.rules")}</TableHead>
                    <TableHead>{t("common.status")}</TableHead>
                    <TableHead className="w-28 text-right">
                      <span className="sr-only">{t("common.actions")}</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((lt) => (
                    <TableRow key={lt.id}>
                      <TableCell className="font-mono">{lt.code}</TableCell>
                      <TableCell>
                        <div className="font-medium">{lt.name}</div>
                        {lt.description ? (
                          <div className="text-caption text-text-muted max-w-xs truncate">
                            {lt.description}
                          </div>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        <Badge variant={lt.isPaid ? "info" : "secondary"}>
                          {lt.isPaid ? t("leave.paid") : t("leave.unpaid")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatUnits(lt.defaultAnnualQuota)}
                        <div className="text-caption text-text-muted">
                          {lt.tracksBalance ? t("leave.types.tracked") : t("leave.types.untracked")}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {lt.requiresAttachment ? (
                            <Badge variant="outline">{t("leave.types.requiresAttachment")}</Badge>
                          ) : null}
                          {lt.allowHalfDay ? (
                            <Badge variant="outline">{t("leave.types.allowHalfDay")}</Badge>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={lt.isActive ? "success" : "secondary"}>
                          {lt.isActive ? t("common.active") : t("common.inactive")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t("common.editItem", { name: lt.name })}
                          onClick={() => {
                            setEditing(lt);
                            setFormOpen(true);
                          }}
                        >
                          <PencilIcon aria-hidden />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t("common.deleteItem", { name: lt.name })}
                          onClick={() => setDeleting(lt)}
                        >
                          <Trash2Icon aria-hidden />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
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
      <LeaveTypeFormDialog
        leaveType={editing}
        open={formOpen}
        onOpenChange={setFormOpen}
        onSaved={reload}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t("master.deleteTitle", { name: deleting?.name ?? "" })}
        description={t("leave.types.deleteBody")}
        confirmLabel={t("common.delete")}
        destructive
        onConfirm={doDelete}
      />
    </>
  );
}
