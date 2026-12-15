"use client";

import * as React from "react";
import { PencilIcon, PlusIcon, SearchIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@hr/api/core";
import { COMPONENT_KINDS, type ComponentKind, type ComponentOutput } from "@hr/api/merchant";
import { formatMoney } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent } from "@hr/ui/components/card";
import { ConfirmDialog } from "@hr/ui/components/confirm-dialog";
import { Input } from "@hr/ui/components/input";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { PageHeader } from "@hr/ui/components/page-header";
import { PaginationBar } from "@hr/ui/components/pagination-bar";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { useApiList } from "@hr/ui/hooks/use-api";
import { useDebouncedValue } from "@hr/ui/hooks/use-debounced-value";
import { useAuth } from "@/components/auth-provider";
import { ColHead } from "@/components/payroll/payroll-parts";
import { api } from "@/lib/api";
import { CALC_LABEL, KIND_LABEL } from "@/lib/payroll";
import { ComponentFormDialog } from "./component-form-dialog";

const PAGE_SIZE = 20;

/** Pay components master: earnings and deductions that can be assigned to employees. */
export function ComponentsView() {
  const { t, locale } = useI18n();
  const { can } = useAuth();
  const canManage = can("payroll.manage");
  const [search, setSearch] = React.useState("");
  const debounced = useDebouncedValue(search.trim(), 300);
  const [kind, setKind] = React.useState<ComponentKind | "">("");
  const [active, setActive] = React.useState<"" | "true" | "false">("");
  const [page, setPage] = React.useState(1);
  const [editing, setEditing] = React.useState<ComponentOutput | null>(null);
  const [formOpen, setFormOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState<ComponentOutput | null>(null);
  const [inUse, setInUse] = React.useState<ComponentOutput | null>(null);

  React.useEffect(() => setPage(1), [debounced, kind, active]);

  const load = React.useCallback(
    (signal: AbortSignal) =>
      api.payroll.listComponents(
        {
          search: debounced || undefined,
          kind: kind || undefined,
          active: active === "" ? undefined : active === "true",
          page,
          pageSize: PAGE_SIZE,
        },
        signal,
      ),
    [debounced, kind, active, page],
  );
  const { state, reload } = useApiList(load, t("payroll.components.loadFailed"));

  async function doDelete() {
    if (!deleting) return;
    const target = deleting;
    try {
      await api.payroll.removeComponent(target.id);
      toast.success(t("payroll.components.deleted", { name: target.name }));
      if (state.kind === "ok" && state.items.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        // Employees use it: offer to deactivate instead.
        setDeleting(null);
        setInUse(target);
        return;
      }
      toast.error(errorMessage(err, t("payroll.components.deleteFailed")));
      throw err;
    }
  }

  async function deactivate() {
    if (!inUse) return;
    try {
      await api.payroll.updateComponent(inUse.id, {
        code: inUse.code,
        name: inUse.name,
        kind: inUse.kind,
        calc: inUse.calc,
        defaultAmount: inUse.defaultAmount,
        defaultPercent: inUse.defaultPercent,
        taxable: inUse.taxable,
        active: false,
      });
      toast.success(t("payroll.components.deactivated", { name: inUse.name }));
      reload();
    } catch (err) {
      toast.error(errorMessage(err, t("payroll.components.saveFailed")));
      throw err;
    }
  }

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  const filtered = debounced !== "" || kind !== "" || active !== "";

  return (
    <>
      <PageHeader
        title={t("nav.payrollComponents")}
        description={t("payroll.components.description")}
        actions={
          canManage ? (
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <PlusIcon aria-hidden /> {t("payroll.components.new")}
            </Button>
          ) : null
        }
      />
      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative w-full max-w-sm">
              <SearchIcon
                aria-hidden
                className="text-text-muted absolute top-1/2 left-3 size-4 -translate-y-1/2"
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("payroll.components.search")}
                aria-label={t("payroll.components.search")}
                className="pl-9"
              />
            </div>
            <NativeSelect
              aria-label={t("payroll.components.kind")}
              value={kind}
              onChange={(e) => setKind(e.target.value as ComponentKind | "")}
            >
              <NativeSelectOption value="">{t("payroll.components.allKinds")}</NativeSelectOption>
              {COMPONENT_KINDS.map((k) => (
                <NativeSelectOption key={k} value={k}>
                  {t(KIND_LABEL[k])}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <NativeSelect
              aria-label={t("common.status")}
              value={active}
              onChange={(e) => setActive(e.target.value as "" | "true" | "false")}
            >
              <NativeSelectOption value="">{t("common.allStatuses")}</NativeSelectOption>
              <NativeSelectOption value="true">{t("common.active")}</NativeSelectOption>
              <NativeSelectOption value="false">{t("common.inactive")}</NativeSelectOption>
            </NativeSelect>
          </div>
          {state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.items.length === 0 ? (
            <EmptyState
              message={t(
                filtered ? "payroll.components.emptyFiltered" : "payroll.components.empty",
              )}
            />
          ) : (
            <>
              <Table>
                <TableCaption className="sr-only">{t("payroll.components.caption")}</TableCaption>
                <TableHeader>
                  <TableRow>
                    <ColHead>{t("payroll.components.code")}</ColHead>
                    <ColHead>{t("common.name")}</ColHead>
                    <ColHead>{t("payroll.components.kind")}</ColHead>
                    <ColHead>{t("payroll.components.calc")}</ColHead>
                    <ColHead numeric>{t("payroll.components.default")}</ColHead>
                    <ColHead>{t("payroll.components.taxable")}</ColHead>
                    <ColHead>{t("common.status")}</ColHead>
                    {canManage ? (
                      <ColHead className="w-28">
                        <span className="sr-only">{t("common.actions")}</span>
                      </ColHead>
                    ) : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell scope="row" className="font-mono">
                        {c.code}
                      </TableCell>
                      <TableCell className="font-medium">{c.name}</TableCell>
                      <TableCell>
                        <Badge variant={c.kind === "earning" ? "success" : "warning"}>
                          {t(KIND_LABEL[c.kind])}
                        </Badge>
                      </TableCell>
                      <TableCell>{t(CALC_LABEL[c.calc])}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {c.calc === "fixed"
                          ? formatMoney(c.defaultAmount, locale)
                          : `${c.defaultPercent}%`}
                      </TableCell>
                      <TableCell>{c.taxable ? t("common.yes") : t("common.no")}</TableCell>
                      <TableCell>
                        <Badge variant={c.active ? "success" : "secondary"}>
                          {c.active ? t("common.active") : t("common.inactive")}
                        </Badge>
                      </TableCell>
                      {canManage ? (
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t("common.editItem", { name: c.name })}
                            onClick={() => {
                              setEditing(c);
                              setFormOpen(true);
                            }}
                          >
                            <PencilIcon aria-hidden />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t("common.deleteItem", { name: c.name })}
                            onClick={() => setDeleting(c)}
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
                page={state.pagination.page}
                totalPages={state.pagination.totalPages}
                totalItems={state.pagination.totalItems}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>

      <ComponentFormDialog
        component={editing}
        open={formOpen}
        onOpenChange={setFormOpen}
        onSaved={reload}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t("payroll.components.deleteTitle", { name: deleting?.name ?? "" })}
        description={t("payroll.components.deleteBody")}
        confirmLabel={t("common.delete")}
        destructive
        onConfirm={doDelete}
      />
      <ConfirmDialog
        open={inUse !== null}
        onOpenChange={(o) => !o && setInUse(null)}
        title={t("payroll.components.inUseTitle", { name: inUse?.name ?? "" })}
        description={t("payroll.components.inUseBody")}
        confirmLabel={t("payroll.components.deactivate")}
        onConfirm={deactivate}
      />
    </>
  );
}
