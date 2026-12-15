"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import type { PlanPriceOutput } from "@hr/api/platform";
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
import { Textarea } from "@hr/ui/components/textarea";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { api } from "@/lib/api";
import { priceVersionSchema, todayLocal, type PriceVersionValues } from "@/lib/billing";

interface PriceVersionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  planId: string;
  planName: string;
  /** A version not yet in force to edit; null adds a new version. */
  version: PlanPriceOutput | null;
  onSaved: () => void;
}

export function PriceVersionDialog({
  open,
  onOpenChange,
  planId,
  planName,
  version,
  onSaved,
}: PriceVersionDialogProps) {
  const { t } = useI18n();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PriceVersionValues>({ resolver: zodResolver(priceVersionSchema) });

  React.useEffect(() => {
    if (!open) return;
    reset(
      version
        ? {
            planId,
            effectiveFrom: version.effectiveFrom ?? "",
            monthlyPrice: version.monthlyPrice,
            annualPrice: version.annualPrice,
            perEmployeePrice: version.perEmployeePrice,
            includedEmployees: version.includedEmployees,
            note: version.note,
          }
        : {
            planId,
            effectiveFrom: todayLocal(),
            monthlyPrice: 0,
            annualPrice: 0,
            perEmployeePrice: 0,
            includedEmployees: 0,
            note: "",
          },
    );
    setServerError(null);
  }, [open, version, planId, reset]);

  async function onSubmit(raw: PriceVersionValues) {
    const v = priceVersionSchema.parse(raw);
    setServerError(null);
    try {
      if (version) {
        await api.billing.planPrices.update(version.id, {
          monthlyPrice: v.monthlyPrice,
          annualPrice: v.annualPrice,
          perEmployeePrice: v.perEmployeePrice,
          includedEmployees: v.includedEmployees,
          effectiveFrom: v.effectiveFrom,
          note: v.note,
        });
      } else {
        await api.billing.planPrices.create(v);
      }
      toast.success(t("admin.billing.prices.saved"));
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: [
            "effectiveFrom",
            "monthlyPrice",
            "annualPrice",
            "perEmployeePrice",
            "includedEmployees",
            "note",
          ],
          conflictField: "effectiveFrom",
          fallback: t("admin.billing.prices.saveFailed"),
        }),
      );
    }
  }

  const numberError = t("admin.billing.prices.numberInvalid");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {version ? t("admin.billing.prices.edit") : t("admin.billing.prices.new")} · {planName}
          </DialogTitle>
          <DialogDescription>{t("admin.billing.prices.dialogDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="pv-from"
            label={t("admin.billing.prices.effectiveFrom")}
            error={errors.effectiveFrom?.message}
            required
            className="sm:col-span-2"
          >
            <Input type="date" {...register("effectiveFrom")} />
          </FormField>
          <FormField
            id="pv-monthly"
            label={t("admin.billing.prices.monthly")}
            error={errors.monthlyPrice ? numberError : undefined}
            required
          >
            <Input
              type="number"
              min={0}
              step={1}
              {...register("monthlyPrice", { valueAsNumber: true })}
            />
          </FormField>
          <FormField
            id="pv-annual"
            label={t("admin.billing.prices.annual")}
            error={errors.annualPrice ? numberError : undefined}
            required
          >
            <Input
              type="number"
              min={0}
              step={1}
              {...register("annualPrice", { valueAsNumber: true })}
            />
          </FormField>
          <FormField
            id="pv-included"
            label={t("admin.billing.prices.included")}
            error={errors.includedEmployees ? numberError : undefined}
            required
          >
            <Input
              type="number"
              min={0}
              step={1}
              {...register("includedEmployees", { valueAsNumber: true })}
            />
          </FormField>
          <FormField
            id="pv-per-employee"
            label={t("admin.billing.prices.perEmployee")}
            error={errors.perEmployeePrice ? numberError : undefined}
            required
          >
            <Input
              type="number"
              min={0}
              step={1}
              {...register("perEmployeePrice", { valueAsNumber: true })}
            />
          </FormField>
          <FormField
            id="pv-note"
            label={t("admin.billing.prices.note")}
            error={errors.note?.message}
            className="sm:col-span-2"
          >
            <Textarea rows={2} maxLength={500} {...register("note")} />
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
