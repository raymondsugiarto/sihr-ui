"use client";

import * as React from "react";
import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import type { ComponentOutput, PayItemOutput } from "@hr/api/merchant";
import { formatMoney } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { ConfirmDialog } from "@hr/ui/components/confirm-dialog";
import { EmptyState, ErrorState, LoadingState } from "@hr/ui/components/states";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { loadAllPages, useApiResource } from "@hr/ui/hooks/use-api";
import { useAuth } from "@/components/auth-provider";
import { PayItemDialog } from "@/components/payroll/pay-item-dialog";
import { ColHead } from "@/components/payroll/payroll-parts";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";
import { KIND_LABEL } from "@/lib/payroll";

/** Recurring allowances and deductions of one employee, with add / edit / remove. */
export function PayItemsSection({ employeeId }: { employeeId: string }) {
  const { t, locale } = useI18n();
  const { can } = useAuth();
  const fmt = useFormat();
  const canManage = can("payroll.manage");
  const [editing, setEditing] = React.useState<PayItemOutput | null>(null);
  const [formOpen, setFormOpen] = React.useState(false);
  const [removing, setRemoving] = React.useState<PayItemOutput | null>(null);

  const load = React.useCallback(
    (signal: AbortSignal) => api.payroll.listPayItems(employeeId, signal),
    [employeeId],
  );
  const { state, reload } = useApiResource(load, t("payroll.items.loadFailed"));

  // Assignable components: the active ones (all pages, the backend caps a page at 100).
  const loadComponents = React.useCallback(
    (signal: AbortSignal): Promise<ComponentOutput[]> =>
      loadAllPages((page) =>
        api.payroll.listComponents({ active: true, page, pageSize: 100 }, signal),
      ),
    [],
  );
  const components = useApiResource(loadComponents, t("payroll.components.loadFailed"));

  async function doRemove() {
    if (!removing) return;
    try {
      await api.payroll.removePayItem(employeeId, removing.id);
      toast.success(t("payroll.items.removed"));
      reload();
    } catch (err) {
      toast.error(errorMessage(err, t("payroll.items.removeFailed")));
      throw err;
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("payroll.items.title")}</CardTitle>
        <CardDescription>{t("payroll.items.description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {canManage ? (
          <div>
            <Button
              variant="outline"
              disabled={components.state.kind !== "ok"}
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <PlusIcon aria-hidden /> {t("payroll.items.add")}
            </Button>
          </div>
        ) : null}
        {state.kind === "loading" ? (
          <LoadingState rows={3} />
        ) : state.kind !== "ok" ? (
          <ErrorState message={state.message} onRetry={reload} />
        ) : state.data.length === 0 ? (
          <EmptyState message={t("payroll.items.empty")} />
        ) : (
          <Table>
            <TableCaption className="sr-only">{t("payroll.items.caption")}</TableCaption>
            <TableHeader>
              <TableRow>
                <ColHead>{t("payroll.items.col.component")}</ColHead>
                <ColHead numeric>{t("payroll.items.col.value")}</ColHead>
                <ColHead>{t("payroll.items.col.from")}</ColHead>
                <ColHead>{t("payroll.items.col.to")}</ColHead>
                {canManage ? (
                  <ColHead className="w-28">
                    <span className="sr-only">{t("common.actions")}</span>
                  </ColHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.data.map((p) => (
                <TableRow key={p.id}>
                  <TableCell scope="row">
                    <div className="font-medium">{p.componentName}</div>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="text-caption text-text-muted font-mono">
                        {p.componentCode}
                      </span>
                      <Badge variant={p.kind === "earning" ? "success" : "warning"}>
                        {t(KIND_LABEL[p.kind])}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {p.calc === "fixed"
                      ? formatMoney(p.effectiveAmount, locale)
                      : `${p.effectivePercent}%`}
                  </TableCell>
                  <TableCell className="tabular-nums">{fmt.date(p.effectiveFrom)}</TableCell>
                  <TableCell className="tabular-nums">
                    {p.effectiveTo ? fmt.date(p.effectiveTo) : t("payroll.items.openEnded")}
                  </TableCell>
                  {canManage ? (
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t("payroll.items.edit", { name: p.componentName })}
                        onClick={() => {
                          setEditing(p);
                          setFormOpen(true);
                        }}
                      >
                        <PencilIcon aria-hidden />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t("payroll.items.remove", { name: p.componentName })}
                        onClick={() => setRemoving(p)}
                      >
                        <Trash2Icon aria-hidden />
                      </Button>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
      <PayItemDialog
        employeeId={employeeId}
        item={editing}
        components={components.state.kind === "ok" ? components.state.data : []}
        today={fmt.today()}
        open={formOpen}
        onOpenChange={setFormOpen}
        onSaved={reload}
      />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(o) => !o && setRemoving(null)}
        title={t("payroll.items.removeTitle", { name: removing?.componentName ?? "" })}
        description={t("payroll.items.removeBody")}
        confirmLabel={t("common.delete")}
        destructive
        onConfirm={doRemove}
      />
    </Card>
  );
}
