"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, MoonIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import type { ShiftOutput } from "@hr/api/merchant";
import { formatMinutes } from "@hr/core/format";
import { useT } from "@hr/core/i18n";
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
import { useApiList } from "@hr/ui/hooks/use-api";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { useAuth } from "@/components/auth-provider";
import { ColorDot } from "@/components/roster/shift-chip";
import { invalidateMasterData } from "@/hooks/use-master-data";
import { api } from "@/lib/api";
import { crossesMidnight, shiftTimeLabel, shiftWorkMinutes } from "@/lib/roster";
import { shiftSchema, type ShiftValues } from "@/lib/schemas";

const DEFAULT_COLORS = [
  "#2563EB",
  "#16A34A",
  "#F59E0B",
  "#DC2626",
  "#7C3AED",
  "#0891B2",
  "#DB2777",
  "#4B5563",
];

function ShiftFormDialog({
  shift,
  open,
  onOpenChange,
  onSaved,
}: {
  shift: ShiftOutput | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSaved: () => void;
}) {
  const t = useT();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const empty: ShiftValues = {
    code: "",
    name: "",
    startTime: "08:00",
    endTime: "17:00",
    breakMinutes: 60,
    color: DEFAULT_COLORS[0]!,
    isActive: true,
  };
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ShiftValues>({ resolver: zodResolver(shiftSchema), defaultValues: empty });

  React.useEffect(() => {
    if (!open) return;
    reset(
      shift
        ? {
            code: shift.code,
            name: shift.name,
            startTime: shift.startTime,
            endTime: shift.endTime,
            breakMinutes: shift.breakMinutes,
            color: shift.color,
            isActive: shift.isActive,
          }
        : empty,
    );
    setServerError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, shift, reset]);

  const [start, end, brk, color] = watch(["startTime", "endTime", "breakMinutes", "color"]);
  const validTimes = /^\d{2}:\d{2}$/.test(start) && /^\d{2}:\d{2}$/.test(end);
  const night = validTimes && crossesMidnight(start, end);

  async function onSubmit(v: ShiftValues) {
    setServerError(null);
    const input = { ...v, color: v.color || undefined };
    try {
      if (shift) await api.shifts.update(shift.id, input);
      else await api.shifts.create(input);
      toast.success(
        shift ? t("master.updated", { name: v.name }) : t("master.created", { name: v.name }),
      );
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["code", "name", "startTime", "endTime", "breakMinutes", "color"],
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
          <DialogTitle>
            {shift
              ? t("master.editTitle", { noun: t("roster.shift") })
              : t("master.newTitle", { noun: t("roster.shift") })}
          </DialogTitle>
          <DialogDescription>{t("shifts.formDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <FormField id="sh-code" label={t("master.code")} error={errors.code?.message} required>
            <Input className="font-mono" autoComplete="off" {...register("code")} />
          </FormField>
          <FormField id="sh-name" label={t("common.name")} error={errors.name?.message} required>
            <Input autoComplete="off" {...register("name")} />
          </FormField>
          <FormField
            id="sh-start"
            label={t("shifts.start")}
            error={errors.startTime?.message}
            required
          >
            <Input type="time" step={60} {...register("startTime")} />
          </FormField>
          <FormField id="sh-end" label={t("shifts.end")} error={errors.endTime?.message} required>
            <Input type="time" step={60} {...register("endTime")} />
          </FormField>
          <FormField id="sh-break" label={t("shifts.break")} error={errors.breakMinutes?.message}>
            <Input
              type="number"
              min={0}
              max={480}
              step={5}
              {...register("breakMinutes", { valueAsNumber: true })}
            />
          </FormField>
          <div className="text-small flex flex-col justify-end gap-1">
            {validTimes ? (
              <>
                <span>
                  {t("shifts.workTime", {
                    time: formatMinutes(
                      shiftWorkMinutes(start, end, Number.isFinite(brk) ? brk : 0),
                    ),
                  })}
                </span>
                {night ? (
                  <span className="text-info flex items-center gap-1">
                    <MoonIcon aria-hidden className="size-4" /> {t("shifts.crossesMidnight")}
                  </span>
                ) : null}
              </>
            ) : null}
          </div>
          <fieldset className="sm:col-span-2">
            <legend className="pb-2 text-sm font-medium">{t("shifts.color")}</legend>
            <div className="flex flex-wrap items-center gap-2">
              {DEFAULT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setValue("color", c, { shouldDirty: true, shouldValidate: true })}
                  aria-label={c}
                  aria-pressed={color?.toLowerCase() === c.toLowerCase()}
                  className="focus-visible:ring-ring/50 aria-pressed:ring-foreground flex size-10 items-center justify-center rounded-md border outline-none focus-visible:ring-3 aria-pressed:ring-2"
                >
                  <ColorDot color={c} className="size-5" />
                </button>
              ))}
              <Input
                aria-label={t("shifts.colorHex")}
                className="w-32 font-mono"
                {...register("color")}
              />
            </div>
            <FieldError className="pt-1">{errors.color?.message}</FieldError>
          </fieldset>
          <Controller
            control={control}
            name="isActive"
            render={({ field }) => (
              <div className="flex items-center gap-3 sm:col-span-2">
                <Switch id="sh-active" checked={field.value} onCheckedChange={field.onChange} />
                <Label htmlFor="sh-active">{t("shifts.active")}</Label>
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

/** FR-4.1 shift master. */
export function ShiftsView() {
  const t = useT();
  const { can } = useAuth();
  const canWrite = can("shift.write");
  const [page, setPage] = React.useState(1);
  const [editing, setEditing] = React.useState<ShiftOutput | null>(null);
  const [formOpen, setFormOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState<ShiftOutput | null>(null);

  const load = React.useCallback(
    (signal: AbortSignal) => api.shifts.list({ page, pageSize: 20 }, signal),
    [page],
  );
  const { state, reload } = useApiList(load, t("common.loadFailed"));

  const saved = () => {
    invalidateMasterData();
    reload();
  };

  async function doDelete() {
    if (!deleting) return;
    try {
      await api.shifts.remove(deleting.id);
      toast.success(t("master.deleted", { name: deleting.name }));
      saved();
    } catch (err) {
      toast.error(errorMessage(err, t("master.deleteFailed")));
      throw err;
    }
  }

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={t("nav.shifts")}
        description={t("shifts.description")}
        actions={
          canWrite ? (
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <PlusIcon aria-hidden /> {t("shifts.new")}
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
            <EmptyState message={t("shifts.empty")} />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("master.code")}</TableHead>
                    <TableHead>{t("common.name")}</TableHead>
                    <TableHead>{t("shifts.hours")}</TableHead>
                    <TableHead>{t("shifts.break")}</TableHead>
                    <TableHead>{t("shifts.work")}</TableHead>
                    <TableHead>{t("common.status")}</TableHead>
                    {canWrite ? (
                      <TableHead className="w-28 text-right">
                        <span className="sr-only">{t("common.actions")}</span>
                      </TableHead>
                    ) : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell>
                        <span className="flex items-center gap-2 font-mono">
                          <ColorDot color={s.color} /> {s.code}
                        </span>
                      </TableCell>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell className="tabular-nums">
                        <span className="flex items-center gap-1">
                          {shiftTimeLabel(s)}
                          {s.crossesMidnight ? (
                            <MoonIcon
                              aria-label={t("shifts.crossesMidnight")}
                              className="text-info size-4"
                            />
                          ) : null}
                        </span>
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {formatMinutes(s.breakMinutes)}
                      </TableCell>
                      <TableCell className="tabular-nums">{formatMinutes(s.workMinutes)}</TableCell>
                      <TableCell>
                        <Badge variant={s.isActive ? "success" : "secondary"}>
                          {s.isActive ? t("common.active") : t("common.inactive")}
                        </Badge>
                      </TableCell>
                      {canWrite ? (
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t("common.editItem", { name: s.name })}
                            onClick={() => {
                              setEditing(s);
                              setFormOpen(true);
                            }}
                          >
                            <PencilIcon aria-hidden />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t("common.deleteItem", { name: s.name })}
                            onClick={() => setDeleting(s)}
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
      <ShiftFormDialog shift={editing} open={formOpen} onOpenChange={setFormOpen} onSaved={saved} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t("master.deleteTitle", { name: deleting?.name ?? "" })}
        description={t("shifts.deleteBody")}
        confirmLabel={t("common.delete")}
        destructive
        onConfirm={doDelete}
      />
    </>
  );
}
