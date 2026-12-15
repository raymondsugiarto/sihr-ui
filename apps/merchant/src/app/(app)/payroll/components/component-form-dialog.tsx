"use client";

import * as React from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { COMPONENT_CALCS, COMPONENT_KINDS, type ComponentOutput } from "@hr/api/merchant";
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
import {
  CALC_LABEL,
  componentPayload,
  componentSchema,
  KIND_LABEL,
  type ComponentValues,
} from "@/lib/payroll";

const EMPTY: ComponentValues = {
  code: "",
  name: "",
  kind: "earning",
  calc: "fixed",
  defaultAmount: 0,
  defaultPercent: 0,
  taxable: true,
  active: true,
};

const FIELDS = ["code", "name", "kind", "calc", "defaultAmount", "defaultPercent"] as const;

interface ComponentFormDialogProps {
  component: ComponentOutput | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/** Create / edit a pay component (PUT sends the whole record). */
export function ComponentFormDialog({
  component,
  open,
  onOpenChange,
  onSaved,
}: ComponentFormDialogProps) {
  const t = useT();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ComponentValues>({ resolver: zodResolver(componentSchema), defaultValues: EMPTY });
  const calc = useWatch({ control, name: "calc" });

  React.useEffect(() => {
    if (!open) return;
    reset(
      component
        ? {
            code: component.code,
            name: component.name,
            kind: component.kind,
            calc: component.calc,
            defaultAmount: component.defaultAmount,
            defaultPercent: component.defaultPercent,
            taxable: component.taxable,
            active: component.active,
          }
        : EMPTY,
    );
    setServerError(null);
  }, [open, component, reset]);

  async function onSubmit(values: ComponentValues) {
    setServerError(null);
    const body = componentPayload(values);
    try {
      if (component) await api.payroll.updateComponent(component.id, body);
      else await api.payroll.createComponent(body);
      toast.success(t("payroll.components.saved", { name: body.name }));
      onOpenChange(false);
      onSaved();
    } catch (err) {
      // 409: duplicate code, or kind / calc changed while employees use the component.
      setServerError(
        applyApiErrors(err, setError, {
          fields: FIELDS,
          fallback: t("payroll.components.saveFailed"),
        }),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {component ? t("payroll.components.editTitle") : t("payroll.components.newTitle")}
          </DialogTitle>
          <DialogDescription>{t("payroll.components.formDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="pc-code"
            label={t("payroll.components.code")}
            hint={t("payroll.components.codeHint")}
            error={errors.code?.message}
            required
          >
            <Input className="font-mono uppercase" autoComplete="off" {...register("code")} />
          </FormField>
          <FormField id="pc-name" label={t("common.name")} error={errors.name?.message} required>
            <Input autoComplete="off" {...register("name")} />
          </FormField>
          <FormField
            id="pc-kind"
            label={t("payroll.components.kind")}
            error={errors.kind?.message}
            required
          >
            <NativeSelect className="w-full" {...register("kind")}>
              {COMPONENT_KINDS.map((k) => (
                <NativeSelectOption key={k} value={k}>
                  {t(KIND_LABEL[k])}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            id="pc-calc"
            label={t("payroll.components.calc")}
            error={errors.calc?.message}
            required
          >
            <NativeSelect className="w-full" {...register("calc")}>
              {COMPONENT_CALCS.map((c) => (
                <NativeSelectOption key={c} value={c}>
                  {t(CALC_LABEL[c])}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
          <p className="text-caption text-text-muted sm:col-span-2">
            {t("payroll.components.lockedHint")}
          </p>
          {calc === "fixed" ? (
            <FormField
              id="pc-amount"
              label={t("payroll.components.amount")}
              error={errors.defaultAmount?.message}
              className="sm:col-span-2"
              required
            >
              <Input
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                {...register("defaultAmount", { valueAsNumber: true })}
              />
            </FormField>
          ) : (
            <FormField
              id="pc-percent"
              label={t("payroll.components.percent")}
              error={errors.defaultPercent?.message}
              className="sm:col-span-2"
              required
            >
              <Input
                type="number"
                min={0.01}
                max={100}
                step="any"
                inputMode="decimal"
                {...register("defaultPercent", { valueAsNumber: true })}
              />
            </FormField>
          )}
          {(
            [
              { name: "taxable", id: "pc-taxable", label: t("payroll.components.isTaxable") },
              { name: "active", id: "pc-active", label: t("payroll.components.isActive") },
            ] as const
          ).map((s) => (
            <Controller
              key={s.name}
              control={control}
              name={s.name}
              render={({ field }) => (
                <div className="flex items-center gap-3">
                  <Switch id={s.id} checked={field.value} onCheckedChange={field.onChange} />
                  <Label htmlFor={s.id}>{s.label}</Label>
                </div>
              )}
            />
          ))}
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
