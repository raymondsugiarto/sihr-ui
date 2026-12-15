"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { PTKP_STATUSES, type TaxProfileOutput } from "@hr/api/merchant";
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
import { Label } from "@hr/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { Switch } from "@hr/ui/components/switch";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { api } from "@/lib/api";
import { digitsOnly, taxProfileSchema, type TaxProfileValues } from "@/lib/statutory";

interface TaxProfileDialogProps {
  employeeId: string;
  /** Prefills the form; the full tax number is only ever shown here (and only to tenant admins). */
  profile: TaxProfileOutput;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (profile: TaxProfileOutput) => void;
}

function defaults(p: TaxProfileOutput): TaxProfileValues {
  return {
    ptkpStatus: p.ptkpStatus === "" ? "TK/0" : p.ptkpStatus,
    taxNumber: p.taxNumber,
    // a profile that was never saved starts with everything on
    taxEnabled: p.configured ? p.taxEnabled : true,
    bpjsKesehatan: p.configured ? p.bpjsKesehatan : true,
    bpjsJht: p.configured ? p.bpjsJht : true,
    bpjsJp: p.configured ? p.bpjsJp : true,
  };
}

const SWITCHES = [
  ["taxEnabled", "tp-tax", "payroll.taxProfile.taxEnabled", "payroll.taxProfile.taxEnabledHint"],
  ["bpjsKesehatan", "tp-kes", "payroll.taxProfile.bpjsKesehatan", null],
  ["bpjsJht", "tp-jht", "payroll.taxProfile.bpjsJht", null],
  ["bpjsJp", "tp-jp", "payroll.taxProfile.bpjsJp", null],
] as const;

/** Sets the PTKP status, tax number and the tax / BPJS enrolment of an employee (admin only). */
export function TaxProfileDialog({
  employeeId,
  profile,
  open,
  onOpenChange,
  onSaved,
}: TaxProfileDialogProps) {
  const t = useT();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TaxProfileValues>({
    resolver: zodResolver(taxProfileSchema),
    defaultValues: defaults(profile),
  });

  React.useEffect(() => {
    if (!open) return;
    reset(defaults(profile));
    setServerError(null);
  }, [open, profile, reset]);

  async function onSubmit(values: TaxProfileValues) {
    setServerError(null);
    try {
      const out = await api.payroll.setTaxProfile(employeeId, values);
      toast.success(t("payroll.taxProfile.saved"));
      onOpenChange(false);
      onSaved(out);
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["ptkpStatus", "taxNumber"],
          fallback: t("payroll.taxProfile.saveFailed"),
        }),
      );
    }
  }

  const taxNumber = register("taxNumber");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("payroll.taxProfile.dialogTitle")}</DialogTitle>
          <DialogDescription>{t("payroll.taxProfile.dialogDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <FormField
            id="tp-ptkp"
            label={t("payroll.taxProfile.ptkpStatus")}
            error={errors.ptkpStatus?.message}
            required
          >
            <NativeSelect className="w-full" {...register("ptkpStatus")}>
              {PTKP_STATUSES.map((s) => (
                <NativeSelectOption key={s} value={s}>
                  {s}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            id="tp-number"
            label={t("payroll.taxProfile.taxNumber")}
            hint={t("payroll.taxProfile.taxNumberHint")}
            error={errors.taxNumber?.message}
          >
            <Input
              inputMode="numeric"
              autoComplete="off"
              maxLength={16}
              {...taxNumber}
              onChange={(e) => {
                e.target.value = digitsOnly(e.target.value);
                return taxNumber.onChange(e);
              }}
            />
          </FormField>
          {SWITCHES.map(([name, id, label, hint]) => (
            <Controller
              key={name}
              control={control}
              name={name}
              render={({ field }) => (
                <div className="flex items-start gap-3">
                  <Switch id={id} checked={field.value} onCheckedChange={field.onChange} />
                  <div className="flex flex-col gap-1">
                    <Label htmlFor={id}>{t(label)}</Label>
                    {hint ? <p className="text-caption text-text-muted">{t(hint)}</p> : null}
                  </div>
                </div>
              )}
            />
          ))}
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
