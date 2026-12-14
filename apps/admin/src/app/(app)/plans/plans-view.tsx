"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import type { PlanOutput } from "@hr/api/platform";
import { formatNumber } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent } from "@hr/ui/components/card";
import { ConfirmDialog } from "@hr/ui/components/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@hr/ui/components/dialog";
import { FieldError } from "@hr/ui/components/field-error";
import { FormField } from "@hr/ui/components/form-field";
import { Input } from "@hr/ui/components/input";
import { Label } from "@hr/ui/components/label";
import { PageHeader } from "@hr/ui/components/page-header";
import { PaginationBar } from "@hr/ui/components/pagination-bar";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { Switch } from "@hr/ui/components/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { Textarea } from "@hr/ui/components/textarea";
import { useApiList } from "@hr/ui/hooks/use-api";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import { parseFeatures, planSchema, type PlanValues } from "@/lib/schemas";

const EMPTY: PlanValues = {
  code: "",
  name: "",
  description: "",
  maxEmployees: 50,
  features: "",
  isActive: true,
};

function PlanDialog({
  plan,
  open,
  onOpenChange,
  onSaved,
}: {
  plan: PlanOutput | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PlanValues>({ resolver: zodResolver(planSchema), defaultValues: EMPTY });

  React.useEffect(() => {
    if (!open) return;
    reset(
      plan
        ? {
            code: plan.code,
            name: plan.name,
            description: plan.description,
            maxEmployees: plan.maxEmployees,
            features: plan.features.join(", "),
            isActive: plan.isActive,
          }
        : EMPTY,
    );
    setServerError(null);
  }, [open, plan, reset]);

  async function onSubmit(v: PlanValues) {
    setServerError(null);
    const input = {
      ...v,
      description: v.description || undefined,
      features: parseFeatures(v.features),
    };
    try {
      if (plan) await api.plans.update(plan.id, input);
      else await api.plans.create(input);
      toast.success(
        plan ? t("master.updated", { name: v.name }) : t("master.created", { name: v.name }),
      );
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["code", "name", "description", "maxEmployees", "features"],
          conflictField: "code",
          fallback: t("master.saveFailed"),
        }),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{plan ? t("admin.plans.edit") : t("admin.plans.new")}</DialogTitle>
          <DialogDescription>{t("admin.plans.description")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <FormField id="p-code" label={t("master.code")} error={errors.code?.message} required>
            <Input className="font-mono" autoComplete="off" {...register("code")} />
          </FormField>
          <FormField id="p-name" label={t("common.name")} error={errors.name?.message} required>
            <Input autoComplete="off" {...register("name")} />
          </FormField>
          <FormField
            id="p-max"
            label={t("admin.plans.maxEmployees")}
            error={errors.maxEmployees?.message}
            required
          >
            <Input type="number" min={1} {...register("maxEmployees", { valueAsNumber: true })} />
          </FormField>
          <FormField
            id="p-features"
            label={t("admin.plans.features")}
            error={errors.features?.message}
            hint={t("admin.plans.featuresHint")}
          >
            <Input autoComplete="off" {...register("features")} />
          </FormField>
          <FormField
            id="p-desc"
            label={t("master.descriptionLabel")}
            error={errors.description?.message}
            className="sm:col-span-2"
          >
            <Textarea rows={2} {...register("description")} />
          </FormField>
          <Controller
            control={control}
            name="isActive"
            render={({ field }) => (
              <div className="flex items-center gap-3 sm:col-span-2">
                <Switch id="p-active" checked={field.value} onCheckedChange={field.onChange} />
                <Label htmlFor="p-active">{t("admin.plans.active")}</Label>
              </div>
            )}
          />
          <FieldError role="alert" className="sm:col-span-2">
            {serverError}
          </FieldError>
          <DialogFooter className="sm:col-span-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
              {t("common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function PlansView() {
  const { t, locale } = useI18n();
  const { can } = useAuth();
  const [page, setPage] = React.useState(1);
  const [editing, setEditing] = React.useState<PlanOutput | null>(null);
  const [formOpen, setFormOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState<PlanOutput | null>(null);
  const load = React.useCallback(
    (signal: AbortSignal) => api.plans.list({ page, pageSize: 20 }, signal),
    [page],
  );
  const { state, reload } = useApiList(load, t("admin.plans.loadFailed"));

  async function doDelete() {
    if (!deleting) return;
    try {
      await api.plans.remove(deleting.id);
      toast.success(t("master.deleted", { name: deleting.name }));
      reload();
    } catch (err) {
      toast.error(errorMessage(err, t("master.deleteFailed")));
      throw err;
    }
  }

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={t("admin.nav.plans")}
        description={t("admin.plans.description")}
        actions={
          can("plan.write") ? (
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <PlusIcon aria-hidden /> {t("admin.plans.new")}
            </Button>
          ) : null
        }
      />
      <Card>
        <CardContent className="space-y-4">
          {state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.items.length === 0 ? (
            <EmptyState message={t("admin.plans.empty")} />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("master.code")}</TableHead>
                    <TableHead>{t("common.name")}</TableHead>
                    <TableHead className="text-right">{t("admin.plans.maxEmployees")}</TableHead>
                    <TableHead>{t("admin.plans.features")}</TableHead>
                    <TableHead>{t("common.status")}</TableHead>
                    {can("plan.write") ? (
                      <TableHead className="w-28 text-right">
                        <span className="sr-only">{t("common.actions")}</span>
                      </TableHead>
                    ) : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono">{p.code}</TableCell>
                      <TableCell>
                        <div className="font-medium">{p.name}</div>
                        <div className="text-caption text-text-muted max-w-xs truncate">
                          {p.description}
                        </div>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatNumber(p.maxEmployees, locale)}
                      </TableCell>
                      <TableCell>
                        <span className="flex flex-wrap gap-1">
                          {p.features.length > 0
                            ? p.features.map((f) => (
                                <Badge key={f} variant="outline">
                                  {f}
                                </Badge>
                              ))
                            : "—"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={p.isActive ? "success" : "secondary"}>
                          {p.isActive ? t("common.active") : t("common.inactive")}
                        </Badge>
                      </TableCell>
                      {can("plan.write") ? (
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t("common.editItem", { name: p.name })}
                            onClick={() => {
                              setEditing(p);
                              setFormOpen(true);
                            }}
                          >
                            <PencilIcon aria-hidden />
                          </Button>
                          {can("plan.delete") ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={t("common.deleteItem", { name: p.name })}
                              onClick={() => setDeleting(p)}
                            >
                              <Trash2Icon aria-hidden />
                            </Button>
                          ) : null}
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
      <PlanDialog plan={editing} open={formOpen} onOpenChange={setFormOpen} onSaved={reload} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t("master.deleteTitle", { name: deleting?.name ?? "" })}
        description={t("admin.plans.deleteBody")}
        confirmLabel={t("common.delete")}
        destructive
        onConfirm={doDelete}
      />
    </>
  );
}
