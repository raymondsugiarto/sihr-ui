"use client";

import * as React from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, PlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import type { BracketVersionOutput } from "@hr/api/merchant";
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
import {
  bracketsPayload,
  bracketsSchema,
  bracketsToValues,
  type BracketsValues,
} from "@/lib/statutory";

interface BracketsDialogProps {
  /** The version to correct or to copy into a new date. */
  version: BracketVersionOutput | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

const EMPTY_ROW = { lowerBound: "", upperBound: "", ratePercent: "" };

/** Edits a whole progressive-bracket version (1-20 rows); a new date adds a version. */
export function BracketsDialog({ version, open, onOpenChange, onSaved }: BracketsDialogProps) {
  const t = useT();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const values = () => bracketsToValues(version?.effectiveFrom ?? "", version?.brackets ?? []);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BracketsValues>({ resolver: zodResolver(bracketsSchema), defaultValues: values() });
  const { fields, append, remove } = useFieldArray({ control, name: "brackets" });

  React.useEffect(() => {
    if (!open) return;
    reset(bracketsToValues(version?.effectiveFrom ?? "", version?.brackets ?? []));
    setServerError(null);
  }, [open, version, reset]);

  async function onSubmit(v: BracketsValues) {
    setServerError(null);
    try {
      await api.payroll.setStatutoryBrackets(bracketsPayload(v));
      toast.success(t("payroll.statutory.brackets.saved"));
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["effectiveFrom"],
          fallback: t("payroll.statutory.brackets.saveFailed"),
        }),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("payroll.statutory.brackets.dialogTitle")}</DialogTitle>
          <DialogDescription>{t("payroll.statutory.brackets.dialogDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <FormField
            id="br-from"
            label={t("payroll.statutory.col.from")}
            hint={t("payroll.statutory.firstOfMonthHint")}
            error={errors.effectiveFrom?.message}
            required
          >
            <Input type="date" {...register("effectiveFrom")} />
          </FormField>
          <ul className="space-y-3">
            {fields.map((f, i) => (
              <li key={f.id} className="grid items-start gap-2 sm:grid-cols-[1fr_1fr_8rem_auto]">
                <FormField
                  id={`br-lower-${i}`}
                  label={t("payroll.statutory.col.lower")}
                  error={errors.brackets?.[i]?.lowerBound?.message}
                >
                  <Input
                    inputMode="numeric"
                    autoComplete="off"
                    {...register(`brackets.${i}.lowerBound`)}
                  />
                </FormField>
                <FormField
                  id={`br-upper-${i}`}
                  label={t("payroll.statutory.col.upper")}
                  hint={t("payroll.statutory.brackets.upperHint")}
                  error={errors.brackets?.[i]?.upperBound?.message}
                >
                  <Input
                    inputMode="numeric"
                    autoComplete="off"
                    {...register(`brackets.${i}.upperBound`)}
                  />
                </FormField>
                <FormField
                  id={`br-rate-${i}`}
                  label={t("payroll.statutory.col.rate")}
                  error={errors.brackets?.[i]?.ratePercent?.message}
                >
                  <Input
                    inputMode="decimal"
                    autoComplete="off"
                    {...register(`brackets.${i}.ratePercent`)}
                  />
                </FormField>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="sm:mt-6"
                  disabled={fields.length <= 1}
                  aria-label={t("payroll.statutory.brackets.removeRow", { n: i + 1 })}
                  onClick={() => remove(i)}
                >
                  <Trash2Icon aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
          <FieldError>{errors.brackets?.message ?? errors.brackets?.root?.message}</FieldError>
          <Button
            type="button"
            variant="outline"
            disabled={fields.length >= 20}
            onClick={() => append({ ...EMPTY_ROW })}
          >
            <PlusIcon aria-hidden /> {t("payroll.statutory.brackets.addRow")}
          </Button>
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
