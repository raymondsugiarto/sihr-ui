"use client";

import * as React from "react";
import { PencilIcon, PlusIcon, SearchIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import type { WorkLocationOutput } from "@hr/api/merchant";
import { formatDistance } from "@hr/core/format";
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
import { useAuth } from "@/components/auth-provider";
import { invalidateMasterData } from "@/hooks/use-master-data";
import { api } from "@/lib/api";
import { WorkLocationFormDialog } from "./work-location-form-dialog";

export function WorkLocationsView() {
  const t = useT();
  const { can } = useAuth();
  const canWrite = can("masterdata.write");
  const [search, setSearch] = React.useState("");
  const debounced = useDebouncedValue(search.trim(), 300);
  const [page, setPage] = React.useState(1);
  const [editing, setEditing] = React.useState<WorkLocationOutput | null>(null);
  const [formOpen, setFormOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState<WorkLocationOutput | null>(null);

  React.useEffect(() => setPage(1), [debounced]);

  const load = React.useCallback(
    (signal: AbortSignal) =>
      api.workLocations.list({ search: debounced || undefined, page, pageSize: 20 }, signal),
    [debounced, page],
  );
  const { state, reload } = useApiList(load, t("common.loadFailed"));

  const saved = () => {
    invalidateMasterData();
    reload();
  };

  async function doDelete() {
    if (!deleting) return;
    try {
      await api.workLocations.remove(deleting.id);
      toast.success(t("master.deleted", { name: deleting.name }));
      invalidateMasterData();
      if (state.kind === "ok" && state.items.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (err) {
      toast.error(errorMessage(err, t("master.deleteFailed")));
      throw err;
    }
  }

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={t("nav.workLocations")}
        description={t("locations.description")}
        actions={
          canWrite ? (
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <PlusIcon aria-hidden /> {t("locations.new")}
            </Button>
          ) : null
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
              placeholder={t("master.searchPlaceholder")}
              aria-label={t("master.searchPlaceholder")}
              className="pl-9"
            />
          </div>
          {state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.items.length === 0 ? (
            <EmptyState message={t("master.empty")} />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("master.code")}</TableHead>
                    <TableHead>{t("common.name")}</TableHead>
                    <TableHead>{t("locations.center")}</TableHead>
                    <TableHead>{t("locations.radius")}</TableHead>
                    <TableHead>{t("common.status")}</TableHead>
                    {canWrite ? (
                      <TableHead className="w-28 text-right">
                        <span className="sr-only">{t("common.actions")}</span>
                      </TableHead>
                    ) : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((l) => (
                    <TableRow key={l.id}>
                      <TableCell className="font-mono">{l.code}</TableCell>
                      <TableCell>
                        <div className="font-medium">{l.name}</div>
                        <div className="text-caption text-text-muted max-w-xs truncate">
                          {l.address || "—"}
                        </div>
                      </TableCell>
                      <TableCell className="text-caption font-mono tabular-nums">
                        {l.latitude.toFixed(5)}, {l.longitude.toFixed(5)}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {formatDistance(l.radiusMeters)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={l.isActive ? "success" : "secondary"}>
                          {l.isActive ? t("common.active") : t("common.inactive")}
                        </Badge>
                      </TableCell>
                      {canWrite ? (
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t("common.editItem", { name: l.name })}
                            onClick={() => {
                              setEditing(l);
                              setFormOpen(true);
                            }}
                          >
                            <PencilIcon aria-hidden />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t("common.deleteItem", { name: l.name })}
                            onClick={() => setDeleting(l)}
                          >
                            <Trash2Icon aria-hidden />
                          </Button>
                        </TableCell>
                      ) : null}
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
      <WorkLocationFormDialog
        location={editing}
        open={formOpen}
        onOpenChange={setFormOpen}
        onSaved={saved}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t("master.deleteTitle", { name: deleting?.name ?? "" })}
        description={t("master.deleteBody")}
        confirmLabel={t("common.delete")}
        destructive
        onConfirm={doDelete}
      />
    </>
  );
}
