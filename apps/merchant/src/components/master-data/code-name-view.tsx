"use client";

import * as React from "react";
import { PencilIcon, PlusIcon, SearchIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage, type ListOutput } from "@hr/api/core";
import type { DepartmentOutput, PositionOutput } from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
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
import { useMasterData, invalidateMasterData } from "@/hooks/use-master-data";
import { api } from "@/lib/api";
import { CodeNameFormDialog } from "./code-name-form-dialog";

export type CodeNameKind = "department" | "position";
export type CodeNameRecord = DepartmentOutput | PositionOutput;

const PAGE_SIZE = 20;

/** List + create/edit/delete for departments and positions (FR-2.4). */
export function CodeNameView({ kind }: { kind: CodeNameKind }) {
  const t = useT();
  const { can } = useAuth();
  const canWrite = can("masterdata.write");
  const { departments } = useMasterData();
  const [search, setSearch] = React.useState("");
  const debounced = useDebouncedValue(search.trim(), 300);
  const [page, setPage] = React.useState(1);
  const [editing, setEditing] = React.useState<CodeNameRecord | null>(null);
  const [formOpen, setFormOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState<CodeNameRecord | null>(null);

  React.useEffect(() => setPage(1), [debounced]);

  const resource = kind === "department" ? api.departments : api.positions;
  const load = React.useCallback(
    (signal: AbortSignal): Promise<ListOutput<CodeNameRecord>> =>
      (kind === "department" ? api.departments : api.positions).list(
        { search: debounced || undefined, page, pageSize: PAGE_SIZE },
        signal,
      ),
    [kind, debounced, page],
  );
  const { state, reload } = useApiList<CodeNameRecord>(load, t("common.loadFailed"));

  const saved = () => {
    invalidateMasterData();
    reload();
  };

  async function doDelete() {
    if (!deleting) return;
    try {
      await resource.remove(deleting.id);
      toast.success(t("master.deleted", { name: deleting.name }));
      invalidateMasterData();
      if (state.kind === "ok" && state.items.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (err) {
      toast.error(errorMessage(err, t("master.deleteFailed")));
      throw err;
    }
  }

  const deptName = (id: string | null) => departments.find((d) => d.id === id)?.name ?? "—";
  const title = kind === "department" ? t("nav.departments") : t("nav.positions");

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={title}
        description={t(
          kind === "department" ? "master.departmentsDescription" : "master.positionsDescription",
        )}
        actions={
          canWrite ? (
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <PlusIcon aria-hidden />{" "}
              {t(kind === "department" ? "master.newDepartment" : "master.newPosition")}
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
                    {kind === "position" ? (
                      <TableHead>{t("employees.department")}</TableHead>
                    ) : null}
                    <TableHead>{t("master.descriptionLabel")}</TableHead>
                    {canWrite ? (
                      <TableHead className="w-28 text-right">
                        <span className="sr-only">{t("common.actions")}</span>
                      </TableHead>
                    ) : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-mono">{r.code}</TableCell>
                      <TableCell className="font-medium">{r.name}</TableCell>
                      {kind === "position" ? (
                        <TableCell>
                          {deptName("departmentId" in r ? r.departmentId : null)}
                        </TableCell>
                      ) : null}
                      <TableCell className="text-text-muted max-w-md truncate">
                        {r.description || "—"}
                      </TableCell>
                      {canWrite ? (
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t("common.editItem", { name: r.name })}
                            onClick={() => {
                              setEditing(r);
                              setFormOpen(true);
                            }}
                          >
                            <PencilIcon aria-hidden />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t("common.deleteItem", { name: r.name })}
                            onClick={() => setDeleting(r)}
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
      <CodeNameFormDialog
        kind={kind}
        record={editing}
        departments={departments}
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
