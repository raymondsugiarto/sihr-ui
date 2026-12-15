"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import type { SalaryOutput } from "@hr/api/merchant";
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
import { Textarea } from "@hr/ui/components/textarea";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { api } from "@/lib/api";
import { salarySchema, type SalaryValues } from "@/lib/payroll";

interface SalaryDialogProps {
  employeeId: string;
  /** Prefills the base salary with the one in force. */
  current: SalaryOutput["current"];
  /** Tenant-local today, the default start date. */
  today: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (salary: SalaryOutput) => void;
}

/** Records a salary from a date on: a new date appends to the history, the same date corrects it. */
export function SalaryDialog({
  employeeId,
  current,
  today,
  open,
  onOpenChange,
  onSaved,
}: SalaryDialogProps) {
  const t = useT();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SalaryValues>({
    resolver: zodResolver(salarySchema),
    defaultValues: { baseSalary: current?.baseSalary ?? 0, effectiveFrom: today, note: "" },
  });

  React.useEffect(() => {
    if (!open) return;
    reset({ baseSalary: current?.baseSalary ?? 0, effectiveFrom: today, note: "" });
    setServerError(null);
  }, [open, current, today, reset]);

  async function onSubmit(values: SalaryValues) {
    setServerError(null);
    try {
      const out = await api.payroll.setSalary(employeeId, {
        baseSalary: values.baseSalary,
        effectiveFrom: values.effectiveFrom,
        note: values.note,
      });
      toast.success(t("payroll.salary.saved"));
      onOpenChange(false);
      onSaved(out);
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["baseSalary", "effectiveFrom", "note"],
          fallback: t("payroll.salary.saveFailed"),
        }),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("payroll.salary.dialogTitle")}</DialogTitle>
          <DialogDescription>{t("payroll.salary.dialogDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <FormField
            id="sal-base"
            label={t("payroll.salary.baseSalary")}
            error={errors.baseSalary?.message}
            required
          >
            <Input
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              {...register("baseSalary", { valueAsNumber: true })}
            />
          </FormField>
          <FormField
            id="sal-from"
            label={t("payroll.salary.effectiveFrom")}
            error={errors.effectiveFrom?.message}
            required
          >
            <Input type="date" {...register("effectiveFrom")} />
          </FormField>
          <FormField id="sal-note" label={t("payroll.salary.note")} error={errors.note?.message}>
            <Textarea rows={2} maxLength={255} {...register("note")} />
          </FormField>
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
