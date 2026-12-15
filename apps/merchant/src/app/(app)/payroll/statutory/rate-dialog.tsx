"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { BPJS_PROGRAMS, type StatutoryRateOutput } from "@hr/api/merchant";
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
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { api } from "@/lib/api";
import { rateSchema, type RateValues } from "@/lib/statutory";

interface RateDialogProps {
  /** Prefills the form; null adds a version from scratch. */
  rate: StatutoryRateOutput | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

function defaults(rate: StatutoryRateOutput | null): RateValues {
  return {
    program: rate?.program ?? "kes",
    effectiveFrom: rate?.effectiveFrom ?? "",
    employeePercent: rate?.employeePercent ?? 0,
    employerPercent: rate?.employerPercent ?? 0,
    wageCap: rate?.wageCap ?? 0,
    note: rate?.note ?? "",
  };
}

/** Adds a BPJS rate version (a new date) or corrects one in place (the same date). */
export function RateDialog({ rate, open, onOpenChange, onSaved }: RateDialogProps) {
  const t = useT();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RateValues>({ resolver: zodResolver(rateSchema), defaultValues: defaults(rate) });

  React.useEffect(() => {
    if (!open) return;
    reset(defaults(rate));
    setServerError(null);
  }, [open, rate, reset]);

  async function onSubmit(values: RateValues) {
    setServerError(null);
    try {
      await api.payroll.setStatutoryRate(values);
      toast.success(t("payroll.statutory.rates.saved"));
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: [
            "program",
            "effectiveFrom",
            "employeePercent",
            "employerPercent",
            "wageCap",
            "note",
          ],
          fallback: t("payroll.statutory.rates.saveFailed"),
        }),
      );
    }
  }

  const num = (name: "employeePercent" | "employerPercent" | "wageCap") =>
    register(name, { valueAsNumber: true });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("payroll.statutory.rates.dialogTitle")}</DialogTitle>
          <DialogDescription>{t("payroll.statutory.rates.dialogDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <FormField
            id="rate-program"
            label={t("payroll.statutory.col.program")}
            error={errors.program?.message}
            required
          >
            <NativeSelect className="w-full" {...register("program")}>
              {BPJS_PROGRAMS.map((p) => (
                <NativeSelectOption key={p} value={p}>
                  {t(`payroll.statutory.program.${p}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            id="rate-from"
            label={t("payroll.statutory.col.from")}
            hint={t("payroll.statutory.firstOfMonthHint")}
            error={errors.effectiveFrom?.message}
            required
          >
            <Input type="date" {...register("effectiveFrom")} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="rate-emp"
              label={t("payroll.statutory.col.employee")}
              error={errors.employeePercent?.message}
              required
            >
              <Input type="number" step="any" min={0} max={100} {...num("employeePercent")} />
            </FormField>
            <FormField
              id="rate-er"
              label={t("payroll.statutory.col.employer")}
              error={errors.employerPercent?.message}
              required
            >
              <Input type="number" step="any" min={0} max={100} {...num("employerPercent")} />
            </FormField>
          </div>
          <FormField
            id="rate-cap"
            label={t("payroll.statutory.col.wageCap")}
            hint={t("payroll.statutory.rates.wageCapHint")}
            error={errors.wageCap?.message}
            required
          >
            <Input type="number" min={0} step={1} {...num("wageCap")} />
          </FormField>
          <FormField
            id="rate-note"
            label={t("payroll.statutory.rates.note")}
            error={errors.note?.message}
          >
            <Input maxLength={255} autoComplete="off" {...register("note")} />
          </FormField>
          <p className="text-caption text-text-muted">{t("payroll.statutory.needsReconfirm")}</p>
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
