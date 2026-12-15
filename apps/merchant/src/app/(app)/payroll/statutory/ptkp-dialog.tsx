"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { PTKP_STATUSES, type PtkpVersionOutput } from "@hr/api/merchant";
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
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { api } from "@/lib/api";
import { ptkpSchema, ptkpToValues, type PtkpValues } from "@/lib/statutory";

interface PtkpDialogProps {
  /** The version to correct or to copy into a new date. */
  version: PtkpVersionOutput | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/** Edits the annual PTKP amount of all eight statuses; a new date adds a version. */
export function PtkpDialog({ version, open, onOpenChange, onSaved }: PtkpDialogProps) {
  const t = useT();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const initial = () => ptkpToValues(version?.effectiveFrom ?? "", version?.values ?? []);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PtkpValues>({ resolver: zodResolver(ptkpSchema), defaultValues: initial() });

  React.useEffect(() => {
    if (!open) return;
    reset(ptkpToValues(version?.effectiveFrom ?? "", version?.values ?? []));
    setServerError(null);
  }, [open, version, reset]);

  async function onSubmit(values: PtkpValues) {
    setServerError(null);
    try {
      await api.payroll.setStatutoryPtkp({
        effectiveFrom: values.effectiveFrom,
        values: PTKP_STATUSES.map((status, i) => ({
          status,
          annualAmount: values.values[i]?.annualAmount ?? 0,
        })),
      });
      toast.success(t("payroll.statutory.ptkp.saved"));
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["effectiveFrom"],
          fallback: t("payroll.statutory.ptkp.saveFailed"),
        }),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("payroll.statutory.ptkp.dialogTitle")}</DialogTitle>
          <DialogDescription>{t("payroll.statutory.ptkp.dialogDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <FormField
            id="ptkp-from"
            label={t("payroll.statutory.col.from")}
            hint={t("payroll.statutory.firstOfMonthHint")}
            error={errors.effectiveFrom?.message}
            required
          >
            <Input type="date" {...register("effectiveFrom")} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            {PTKP_STATUSES.map((status, i) => (
              <FormField
                key={status}
                id={`ptkp-${i}`}
                label={`${status} (${t("payroll.statutory.col.annual")})`}
                error={errors.values?.[i]?.annualAmount?.message}
                required
              >
                <Input
                  type="number"
                  min={1}
                  step={1}
                  {...register(`values.${i}.annualAmount`, { valueAsNumber: true })}
                />
              </FormField>
            ))}
          </div>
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
