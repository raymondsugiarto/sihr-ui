"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import type { LeaveTypeOutput } from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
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
import { SearchSelect, type SelectOption } from "@hr/ui/components/search-select";
import { Textarea } from "@hr/ui/components/textarea";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { useEmployeeOptions } from "@/hooks/use-employee-options";
import { api } from "@/lib/api";
import { yearOptions } from "@/lib/leave";
import { leaveAllocateSchema, type LeaveAllocateValues } from "@/lib/schemas";

export interface AllocatePreset {
  employee: SelectOption | null;
  leaveTypeId: string;
  year: number;
  /** Current entitlement, shown as the starting point for "set". */
  entitlement?: number;
}

interface AllocateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preset: AllocatePreset;
  today: string;
  types: LeaveTypeOutput[];
  onSaved: () => void;
}

/** FR-5.2 manual allocation: set the entitlement or adjust it by a delta; a note is mandatory. */
export function AllocateDialog({
  open,
  onOpenChange,
  preset,
  today,
  types,
  onSaved,
}: AllocateDialogProps) {
  const t = useT();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [employee, setEmployee] = React.useState<SelectOption | null>(null);
  const employees = useEmployeeOptions({ status: "active" });
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<LeaveAllocateValues>({
    resolver: zodResolver(leaveAllocateSchema),
    defaultValues: { employeeId: "", leaveTypeId: "", year: 2026, mode: "set", days: 0, note: "" },
  });

  React.useEffect(() => {
    if (!open) return;
    setEmployee(preset.employee);
    reset({
      employeeId: preset.employee?.value ?? "",
      leaveTypeId: preset.leaveTypeId,
      year: preset.year,
      mode: preset.entitlement === undefined ? "set" : "adjust",
      days: 0,
      note: "",
    });
    setServerError(null);
  }, [open, preset, reset]);

  const mode = watch("mode");
  const years = React.useMemo(() => {
    const base = yearOptions(today);
    return base.includes(preset.year) ? base : [...base, preset.year].sort((a, b) => b - a);
  }, [today, preset.year]);

  async function onSubmit(values: LeaveAllocateValues) {
    setServerError(null);
    try {
      const out = await api.leave.allocateBalance(values);
      toast.success(t("leave.balances.allocated", { name: out.employeeName }));
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["employeeId", "leaveTypeId", "year", "mode", "days", "note"],
          fallback: t("leave.balances.allocateFailed"),
        }),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("leave.balances.allocateTitle")}</DialogTitle>
          <DialogDescription>{t("leave.balances.allocateDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="al-employee"
            label={t("leave.employee")}
            error={errors.employeeId?.message}
            className="sm:col-span-2"
            required
          >
            <SearchSelect
              options={employees.options}
              value={employee}
              onChange={(o) => {
                setEmployee(o);
                setValue("employeeId", o?.value ?? "", { shouldValidate: true });
              }}
              onSearch={employees.setQuery}
              placeholder={t("leave.searchEmployee")}
              emptyText={t("common.noResults")}
            />
          </FormField>
          <FormField
            id="al-type"
            label={t("leave.type")}
            error={errors.leaveTypeId?.message}
            required
          >
            <NativeSelect {...register("leaveTypeId")}>
              <NativeSelectOption value="">—</NativeSelectOption>
              {types.map((lt) => (
                <NativeSelectOption key={lt.id} value={lt.id}>
                  {lt.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
          <FormField id="al-year" label={t("leave.balances.year")} error={errors.year?.message}>
            <NativeSelect {...register("year", { valueAsNumber: true })}>
              {years.map((y) => (
                <NativeSelectOption key={y} value={y}>
                  {y}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
          <FormField id="al-mode" label={t("leave.balances.mode")} error={errors.mode?.message}>
            <NativeSelect {...register("mode")}>
              <NativeSelectOption value="set">{t("leave.balances.modeSet")}</NativeSelectOption>
              <NativeSelectOption value="adjust">
                {t("leave.balances.modeAdjust")}
              </NativeSelectOption>
            </NativeSelect>
          </FormField>
          <FormField
            id="al-days"
            label={t("leave.balances.days")}
            error={errors.days?.message}
            hint={
              mode === "set" ? t("leave.balances.daysSetHint") : t("leave.balances.daysAdjustHint")
            }
            required
          >
            <Input
              type="number"
              step={0.5}
              min={mode === "set" ? 0 : -366}
              max={366}
              inputMode="decimal"
              {...register("days", { valueAsNumber: true })}
            />
          </FormField>
          <FormField
            id="al-note"
            label={t("leave.balances.note")}
            error={errors.note?.message}
            hint={t("leave.balances.noteHint")}
            className="sm:col-span-2"
            required
          >
            <Textarea rows={2} {...register("note")} />
          </FormField>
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
