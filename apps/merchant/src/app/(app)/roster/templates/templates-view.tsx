"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import type { ShiftOutput, TemplateOutput } from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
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
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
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
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { ColorDot } from "@/components/roster/shift-chip";
import { useMasterData } from "@/hooks/use-master-data";
import { api } from "@/lib/api";
import { templateSchema, type TemplateValues } from "@/lib/schemas";
import {
  emptyTemplateValues,
  resizeDays,
  templateToValues,
  valuesToTemplateInput,
} from "@/lib/template-form";

function TemplateDialog({
  template,
  shifts,
  open,
  onOpenChange,
  onSaved,
}: {
  template: TemplateOutput | null;
  shifts: ShiftOutput[];
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSaved: () => void;
}) {
  const t = useT();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    getValues,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<TemplateValues>({
    resolver: zodResolver(templateSchema),
    defaultValues: emptyTemplateValues(),
  });

  React.useEffect(() => {
    if (!open) return;
    reset(template ? templateToValues(template) : emptyTemplateValues());
    setServerError(null);
  }, [open, template, reset]);

  const days = watch("days");
  const active = shifts.filter((s) => s.isActive);

  function onCycleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const n = Number(e.target.value);
    setValue("cycleDays", n, { shouldValidate: true });
    if (Number.isFinite(n) && n >= 1 && n <= 56) setValue("days", resizeDays(getValues("days"), n));
  }

  async function onSubmit(v: TemplateValues) {
    setServerError(null);
    try {
      const input = valuesToTemplateInput(v);
      if (template) await api.rosterTemplates.update(template.id, input);
      else await api.rosterTemplates.create(input);
      toast.success(
        template ? t("master.updated", { name: v.name }) : t("master.created", { name: v.name }),
      );
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["name", "description", "cycleDays", "days"],
          fallback: t("master.saveFailed"),
        }),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{template ? t("templates.edit") : t("templates.new")}</DialogTitle>
          <DialogDescription>{t("templates.formDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              id="tp-name"
              label={t("common.name")}
              error={errors.name?.message}
              required
              className="sm:col-span-2"
            >
              <Input autoComplete="off" {...register("name")} />
            </FormField>
            <FormField
              id="tp-cycle"
              label={t("templates.cycleDays")}
              error={errors.cycleDays?.message}
              hint={t("templates.cycleHint")}
              required
            >
              <Input
                type="number"
                min={1}
                max={56}
                {...register("cycleDays", { valueAsNumber: true, onChange: onCycleChange })}
              />
            </FormField>
          </div>
          <FormField
            id="tp-desc"
            label={t("master.descriptionLabel")}
            error={errors.description?.message}
          >
            <Input autoComplete="off" {...register("description")} />
          </FormField>
          <fieldset>
            <legend className="pb-2 text-sm font-medium">{t("templates.days")}</legend>
            <div className="grid max-h-80 gap-2 overflow-y-auto sm:grid-cols-2">
              {days.map((d, i) => (
                <div key={d.dayIndex} className="flex items-center gap-2 rounded-md border p-2">
                  <span className="text-small text-text-muted w-14 shrink-0">
                    {t("templates.dayN", { n: i + 1 })}
                  </span>
                  <NativeSelect
                    aria-label={t("templates.dayN", { n: i + 1 })}
                    className="w-full"
                    value={d.type === "shift" ? `shift:${d.shiftId}` : d.type}
                    onChange={(e) => {
                      const v = e.target.value;
                      const next = v.startsWith("shift:")
                        ? { dayIndex: d.dayIndex, type: "shift" as const, shiftId: v.slice(6) }
                        : { dayIndex: d.dayIndex, type: v as "day_off" | "none", shiftId: "" };
                      setValue(`days.${i}`, next, { shouldValidate: true, shouldDirty: true });
                    }}
                  >
                    <NativeSelectOption value="none">
                      {t("templates.unassigned")}
                    </NativeSelectOption>
                    <NativeSelectOption value="day_off">{t("roster.dayOff")}</NativeSelectOption>
                    {active.map((s) => (
                      <NativeSelectOption key={s.id} value={`shift:${s.id}`}>
                        {s.code} · {s.startTime}–{s.endTime}
                        {s.crossesMidnight ? " +1" : ""}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </div>
              ))}
            </div>
            <FieldError className="pt-2">
              {errors.days?.message ?? errors.days?.root?.message}
            </FieldError>
          </fieldset>
          <FieldError role="alert">{serverError}</FieldError>
          <DialogFooter>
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

/** FR-4.2 recurring patterns / templates (cycles of N days, e.g. 4-on-4-off). */
export function TemplatesView() {
  const t = useT();
  const { shifts } = useMasterData();
  const [page, setPage] = React.useState(1);
  const [editing, setEditing] = React.useState<TemplateOutput | null>(null);
  const [formOpen, setFormOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState<TemplateOutput | null>(null);

  const load = React.useCallback(
    (signal: AbortSignal) => api.rosterTemplates.list({ page, pageSize: 20 }, signal),
    [page],
  );
  const { state, reload } = useApiList(load, t("templates.loadFailed"));

  async function doDelete() {
    if (!deleting) return;
    try {
      await api.rosterTemplates.remove(deleting.id);
      toast.success(t("master.deleted", { name: deleting.name }));
      reload();
    } catch (err) {
      toast.error(errorMessage(err, t("master.deleteFailed")));
      throw err;
    }
  }

  const shiftOf = (id: string | null) => shifts.find((s) => s.id === id);

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={t("nav.templates")}
        description={t("templates.description")}
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <PlusIcon aria-hidden /> {t("templates.new")}
          </Button>
        }
      />
      <Card>
        <CardContent className="space-y-4">
          {state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.items.length === 0 ? (
            <EmptyState message={t("templates.none")} />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("common.name")}</TableHead>
                    <TableHead>{t("templates.cycleDays")}</TableHead>
                    <TableHead>{t("templates.pattern")}</TableHead>
                    <TableHead className="w-28 text-right">
                      <span className="sr-only">{t("common.actions")}</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((tp) => (
                    <TableRow key={tp.id}>
                      <TableCell>
                        <div className="font-medium">{tp.name}</div>
                        <div className="text-caption text-text-muted">{tp.description || ""}</div>
                      </TableCell>
                      <TableCell className="tabular-nums">{tp.cycleDays}</TableCell>
                      <TableCell>
                        <span className="flex flex-wrap gap-1">
                          {Array.from({ length: tp.cycleDays }, (_, i) => {
                            const d = tp.days.find((x) => x.dayIndex === i);
                            const s = d?.type === "shift" ? shiftOf(d.shiftId) : undefined;
                            return (
                              <span
                                key={i}
                                className="text-caption inline-flex items-center gap-1 rounded border px-1"
                              >
                                {s ? (
                                  <>
                                    <ColorDot color={s.color} />
                                    {s.code}
                                  </>
                                ) : d?.type === "day_off" ? (
                                  t("roster.offShort")
                                ) : (
                                  "—"
                                )}
                              </span>
                            );
                          })}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t("common.editItem", { name: tp.name })}
                          onClick={() => {
                            setEditing(tp);
                            setFormOpen(true);
                          }}
                        >
                          <PencilIcon aria-hidden />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t("common.deleteItem", { name: tp.name })}
                          onClick={() => setDeleting(tp)}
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
      <TemplateDialog
        template={editing}
        shifts={shifts}
        open={formOpen}
        onOpenChange={setFormOpen}
        onSaved={reload}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t("master.deleteTitle", { name: deleting?.name ?? "" })}
        description={t("templates.deleteBody")}
        confirmLabel={t("common.delete")}
        destructive
        onConfirm={doDelete}
      />
    </>
  );
}
