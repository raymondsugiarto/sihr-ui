"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import type { ComponentOutput, PayItemOutput } from "@hr/api/merchant";
import { formatMoney } from "@hr/core/format";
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
import { Input } from "@hr/ui/components/input";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { api } from "@/lib/api";
import { payItemAmounts, payItemSchema, type PayItemValues } from "@/lib/payroll";

interface PayItemDialogProps {
  employeeId: string;
  /** null = add a new item. */
  item: PayItemOutput | null;
  /** Active components that can be assigned. */
  components: ComponentOutput[];
  today: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/** Add or edit a recurring pay item; the component of an existing item cannot change. */
export function PayItemDialog({
  employeeId,
  item,
  components,
  today,
  open,
  onOpenChange,
  onSaved,
}: PayItemDialogProps) {
  const { t, locale } = useI18n();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PayItemValues>({
    resolver: zodResolver(payItemSchema),
    defaultValues: { componentId: "", value: "", effectiveFrom: today, effectiveTo: "" },
  });
  const componentId = useWatch({ control, name: "componentId" });

  React.useEffect(() => {
    if (!open) return;
    reset({
      componentId: item?.componentId ?? "",
      value: item ? String((item.calc === "fixed" ? item.amount : item.percent) ?? "") : "",
      effectiveFrom: item?.effectiveFrom ?? today,
      effectiveTo: item?.effectiveTo ?? "",
    });
    setServerError(null);
  }, [open, item, today, reset]);

  const picked = components.find((c) => c.id === componentId);
  const calc = item?.calc ?? picked?.calc ?? null;
  const defaultText = picked
    ? picked.calc === "fixed"
      ? formatMoney(picked.defaultAmount, locale)
      : `${picked.defaultPercent}%`
    : item
      ? item.calc === "fixed"
        ? formatMoney(item.effectiveAmount, locale)
        : `${item.effectivePercent}%`
      : "";

  async function onSubmit(values: PayItemValues) {
    setServerError(null);
    if (!calc) return;
    const body = {
      ...payItemAmounts(calc, values.value),
      effectiveFrom: values.effectiveFrom,
      ...(values.effectiveTo ? { effectiveTo: values.effectiveTo } : {}),
    };
    try {
      if (item) await api.payroll.updatePayItem(employeeId, item.id, body);
      else
        await api.payroll.createPayItem(employeeId, { componentId: values.componentId, ...body });
      toast.success(t("payroll.items.saved"));
      onOpenChange(false);
      onSaved();
    } catch (err) {
      // 409: the component overlaps another period of the same employee (the message says so).
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["componentId", "effectiveFrom", "effectiveTo"],
          fallback: t("payroll.items.saveFailed"),
        }),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {item ? t("payroll.items.editTitle") : t("payroll.items.addTitle")}
          </DialogTitle>
          <DialogDescription>{t("payroll.items.formDescription")}</DialogDescription>
        </DialogHeader>
        {!item && components.length === 0 ? (
          <p role="status" className="text-small text-text-muted">
            {t("payroll.items.noComponents")}
          </p>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
            {item ? (
              <FormField
                id="pi-component"
                label={t("payroll.items.component")}
                className="sm:col-span-2"
              >
                <Input readOnly value={`${item.componentCode} · ${item.componentName}`} />
              </FormField>
            ) : (
              <FormField
                id="pi-component"
                label={t("payroll.items.component")}
                error={errors.componentId?.message}
                className="sm:col-span-2"
                required
              >
                <NativeSelect className="w-full" {...register("componentId")}>
                  <NativeSelectOption value="">
                    {t("payroll.items.componentPlaceholder")}
                  </NativeSelectOption>
                  {components.map((c) => (
                    <NativeSelectOption key={c.id} value={c.id}>
                      {c.code} · {c.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </FormField>
            )}
            {calc ? (
              <FormField
                id="pi-value"
                label={t(
                  calc === "fixed" ? "payroll.items.valueAmount" : "payroll.items.valuePercent",
                )}
                hint={t("payroll.items.valueHint", { value: defaultText })}
                error={errors.value?.message}
                className="sm:col-span-2"
              >
                <Input
                  type="number"
                  min={0}
                  max={calc === "fixed" ? undefined : 100}
                  step={calc === "fixed" ? 1 : "any"}
                  inputMode="decimal"
                  {...register("value")}
                />
              </FormField>
            ) : null}
            <FormField
              id="pi-from"
              label={t("payroll.items.effectiveFrom")}
              error={errors.effectiveFrom?.message}
              required
            >
              <Input type="date" {...register("effectiveFrom")} />
            </FormField>
            <FormField
              id="pi-to"
              label={t("payroll.items.effectiveTo")}
              error={errors.effectiveTo?.message}
            >
              <Input type="date" {...register("effectiveTo")} />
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
        )}
      </DialogContent>
    </Dialog>
  );
}
