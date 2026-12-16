"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import type { SubscriptionOutput } from "@hr/api/platform";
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
import {
  enterpriseDefaults,
  enterpriseInput,
  enterpriseSchema,
  todayLocal,
  type EnterpriseValues,
} from "@/lib/billing";

interface EnterpriseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tenant: { id: string; name: string };
  /** The current subscription, to prefill an existing contract. */
  subscription: SubscriptionOutput | null;
  onSaved: () => void;
}

/** Puts a company on an Enterprise contract: terms, employee cap and the optional monthly price. */
export function EnterpriseDialog({
  open,
  onOpenChange,
  tenant,
  subscription,
  onSaved,
}: EnterpriseDialogProps) {
  const { t } = useI18n();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<EnterpriseValues>({ resolver: zodResolver(enterpriseSchema) });

  React.useEffect(() => {
    if (!open) return;
    reset(enterpriseDefaults(subscription, todayLocal()));
    setServerError(null);
  }, [open, subscription, reset]);

  async function onSubmit(v: EnterpriseValues) {
    setServerError(null);
    try {
      await api.billing.subscriptions.setEnterprise(
        tenant.id,
        enterpriseInput(enterpriseSchema.parse(v)),
      );
      toast.success(t("billing.enterprise.success"));
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: [
            "contractNumber",
            "contractStart",
            "contractEnd",
            "contractTerms",
            "maxEmployees",
            "monthlyPrice",
            "nextInvoiceDate",
          ],
          fallback: t("common.actionFailed"),
        }),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("billing.enterprise.title", { name: tenant.name })}</DialogTitle>
          <DialogDescription>{t("billing.enterprise.description")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="ent-number"
            label={t("billing.enterprise.contractNumber")}
            error={errors.contractNumber?.message}
            required
          >
            <Input maxLength={50} autoComplete="off" {...register("contractNumber")} />
          </FormField>
          <FormField
            id="ent-max"
            label={t("billing.enterprise.maxEmployees")}
            error={errors.maxEmployees?.message}
            required
          >
            <Input
              type="number"
              min={0}
              step={1}
              {...register("maxEmployees", { valueAsNumber: true })}
            />
          </FormField>
          <FormField
            id="ent-start"
            label={t("billing.enterprise.contractStart")}
            error={errors.contractStart?.message}
            required
          >
            <Input type="date" {...register("contractStart")} />
          </FormField>
          <FormField
            id="ent-end"
            label={t("billing.enterprise.contractEnd")}
            error={errors.contractEnd?.message}
          >
            <Input type="date" {...register("contractEnd")} />
          </FormField>
          <FormField
            id="ent-price"
            label={t("billing.enterprise.monthlyPrice")}
            error={errors.monthlyPrice?.message}
          >
            <Input
              type="number"
              min={0}
              step={1}
              {...register("monthlyPrice", { valueAsNumber: true })}
            />
          </FormField>
          <FormField
            id="ent-next"
            label={t("billing.enterprise.nextInvoiceDate")}
            error={errors.nextInvoiceDate?.message}
          >
            <Input type="date" {...register("nextInvoiceDate")} />
          </FormField>
          <FormField
            id="ent-terms"
            label={t("billing.enterprise.terms")}
            error={errors.contractTerms?.message}
            className="sm:col-span-2"
          >
            <Textarea rows={3} maxLength={5000} {...register("contractTerms")} />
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
              {t("billing.enterprise.action")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
