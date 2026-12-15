"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import type { RunOutput } from "@hr/api/merchant";
import { formatMonth } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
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
import { Textarea } from "@hr/ui/components/textarea";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { api } from "@/lib/api";
import { voidSchema, type VoidValues } from "@/lib/payroll";

interface VoidRunDialogProps {
  run: RunOutput;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onVoided: (run: RunOutput) => void;
}

/** Voiding is final: it asks for a reason that is kept on the run. */
export function VoidRunDialog({ run, open, onOpenChange, onVoided }: VoidRunDialogProps) {
  const { t, locale } = useI18n();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<VoidValues>({ resolver: zodResolver(voidSchema), defaultValues: { reason: "" } });

  React.useEffect(() => {
    if (!open) return;
    reset({ reason: "" });
    setServerError(null);
  }, [open, reset]);

  async function onSubmit(values: VoidValues) {
    setServerError(null);
    try {
      onVoided(await api.payroll.voidRun(run.id, values.reason));
      onOpenChange(false);
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, { fields: ["reason"], fallback: t("payroll.action.failed") }),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !isSubmitting && onOpenChange(o)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("payroll.confirm.voidTitle")}</DialogTitle>
          <DialogDescription>
            {t("payroll.confirm.voidBody", { period: formatMonth(run.period, locale) })}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <FormField
            id="void-reason"
            label={t("payroll.confirm.voidReason")}
            error={errors.reason?.message}
            required
          >
            <Textarea rows={3} maxLength={255} {...register("reason")} />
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
            <Button type="submit" variant="destructive" disabled={isSubmitting}>
              {isSubmitting ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
              {t("payroll.action.void")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
