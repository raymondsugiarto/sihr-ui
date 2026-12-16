"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, BILLING_CYCLES, errorMessage } from "@hr/api/core";
import type { PlanOutput, SubscriptionOutput } from "@hr/api/platform";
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
import type { SelectOption } from "@hr/ui/components/search-select";
import { loadAllPages } from "@hr/ui/hooks/use-api";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { api } from "@/lib/api";
import {
  MANUAL_SUBSCRIPTION_STATUSES,
  subscriptionDefaults,
  subscriptionInput,
  subscriptionSchema,
  todayLocal,
  type SubscriptionValues,
} from "@/lib/billing";
import { TenantSelect } from "./tenant-select";

interface SubscriptionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The company; null lets staff pick one. */
  tenant: SelectOption | null;
  onSaved: (subscription: SubscriptionOutput) => void;
}

/** Create or replace a company's subscription (PUT is create-or-replace). */
export function SubscriptionDialog({
  open,
  onOpenChange,
  tenant: fixed,
  onSaved,
}: SubscriptionDialogProps) {
  const { t } = useI18n();
  const [tenant, setTenant] = React.useState<SelectOption | null>(fixed);
  const [plans, setPlans] = React.useState<PlanOutput[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SubscriptionValues>({
    resolver: zodResolver(subscriptionSchema),
    defaultValues: subscriptionDefaults("", null, todayLocal()),
  });

  React.useEffect(() => {
    if (!open) return;
    setTenant(fixed);
    setServerError(null);
  }, [open, fixed]);

  React.useEffect(() => {
    if (!open) return;
    loadAllPages((page) => api.plans.list({ page, pageSize: 100 }))
      .then(setPlans)
      .catch((err: unknown) => setLoadError(errorMessage(err, t("admin.billing.sub.loadFailed"))));
  }, [open, t]);

  const tenantId = tenant?.value ?? "";
  React.useEffect(() => {
    if (!open) return;
    if (!tenantId) {
      reset(subscriptionDefaults("", null, todayLocal()));
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    setLoadError(null);
    api.billing.subscriptions
      .get(tenantId, ctrl.signal)
      .then((sub) => reset(subscriptionDefaults(tenantId, sub, todayLocal())))
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return;
        if (err instanceof ApiError && err.status === 404)
          reset(subscriptionDefaults(tenantId, null, todayLocal()));
        else setLoadError(errorMessage(err, t("admin.billing.sub.loadFailed")));
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [open, tenantId, reset, t]);

  async function onSubmit(v: SubscriptionValues) {
    const parsed = subscriptionSchema.parse(v);
    setServerError(null);
    try {
      const out = await api.billing.subscriptions.set(parsed.tenantId, subscriptionInput(parsed));
      toast.success(t("admin.billing.sub.saved"));
      onOpenChange(false);
      onSaved(out);
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: [
            "planId",
            "billingCycle",
            "startDate",
            "nextInvoiceDate",
            "status",
            "customMonthlyPrice",
            "discountPercent",
            "discountReason",
            "trialEndsAt",
          ],
          fallback: t("admin.billing.sub.saveFailed"),
        }),
      );
    }
  }

  const title = fixed
    ? t("admin.billing.sub.title", { name: fixed.label })
    : t("admin.billing.sub.newTitle");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{t("admin.billing.sub.description")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="sub-tenant"
            label={t("admin.billing.sub.tenant")}
            required
            className="sm:col-span-2"
          >
            <TenantSelect
              value={tenant}
              disabled={fixed !== null}
              onChange={setTenant}
              placeholder={t("admin.billing.invoices.tenantPlaceholder")}
            />
          </FormField>
          <FormField
            id="sub-plan"
            label={t("admin.billing.sub.plan")}
            error={errors.planId ? t("admin.billing.sub.planRequired") : undefined}
            required
          >
            <NativeSelect className="w-full" {...register("planId")}>
              <NativeSelectOption value="">—</NativeSelectOption>
              {plans.map((p) => (
                <NativeSelectOption key={p.id} value={p.id}>
                  {p.name} ({p.code})
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
          <FormField id="sub-cycle" label={t("admin.billing.sub.cycle")} required>
            <NativeSelect className="w-full" {...register("billingCycle")}>
              {BILLING_CYCLES.map((c) => (
                <NativeSelectOption key={c} value={c}>
                  {t(`billing.cycle.${c}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            id="sub-start"
            label={t("admin.billing.sub.startDate")}
            error={errors.startDate ? t("admin.billing.sub.dateRequired") : undefined}
            required
          >
            <Input type="date" {...register("startDate")} />
          </FormField>
          <FormField
            id="sub-next"
            label={t("admin.billing.sub.nextInvoiceDate")}
            error={errors.nextInvoiceDate ? t("admin.billing.sub.dateRequired") : undefined}
          >
            <Input type="date" {...register("nextInvoiceDate")} />
          </FormField>
          <FormField id="sub-status" label={t("admin.billing.sub.status")} required>
            <NativeSelect className="w-full" {...register("status")}>
              {MANUAL_SUBSCRIPTION_STATUSES.map((s) => (
                <NativeSelectOption key={s} value={s}>
                  {t(`billing.subStatus.${s}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            id="sub-trial"
            label={t("admin.billing.sub.trialEndsAt")}
            error={errors.trialEndsAt ? t("admin.billing.sub.dateRequired") : undefined}
          >
            <Input type="date" {...register("trialEndsAt")} />
          </FormField>
          <FormField
            id="sub-custom"
            label={t("admin.billing.sub.customPrice")}
            hint={t("admin.billing.sub.customPriceHint")}
            error={errors.customMonthlyPrice?.message}
            className="sm:col-span-2"
          >
            <Input
              type="number"
              min={0}
              step={1}
              {...register("customMonthlyPrice", {
                setValueAs: (v) => (v === "" || v === null ? Number.NaN : Number(v)),
              })}
            />
          </FormField>
          <FormField
            id="sub-discount"
            label={t("admin.billing.sub.discount")}
            error={errors.discountPercent ? t("admin.billing.sub.discountInvalid") : undefined}
          >
            <Input
              type="number"
              min={0}
              max={100}
              step="0.01"
              {...register("discountPercent", { valueAsNumber: true })}
            />
          </FormField>
          <FormField
            id="sub-discount-reason"
            label={t("admin.billing.sub.discountReason")}
            error={
              errors.discountReason ? t("admin.billing.sub.discountReasonRequired") : undefined
            }
          >
            <Input maxLength={255} autoComplete="off" {...register("discountReason")} />
          </FormField>
          <FieldError role="alert" className="sm:col-span-2">
            {loadError ?? serverError}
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
            <Button type="submit" disabled={isSubmitting || loading || !tenantId}>
              {isSubmitting || loading ? (
                <Loader2Icon aria-hidden className="animate-spin" />
              ) : null}
              {t("common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
