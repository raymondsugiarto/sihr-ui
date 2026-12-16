"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { BILLING_CYCLES } from "@hr/api/core";
import type { BillingCatalogOutput, CatalogPlanOutput, CheckoutOutput } from "@hr/api/merchant";
import { formatMoney, formatNumber } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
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
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { EmptyState, ErrorState, LoadingState } from "@hr/ui/components/states";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { cn } from "@hr/ui/lib/utils";
import { api } from "@/lib/api";
import { VirtualAccountPanel } from "./va-panel";

interface PlanPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called after a virtual account was opened (the new invoice is in the list). */
  onCheckout: () => void;
}

/** Choose a plan, a billing cycle and a bank; the result is a DOKU virtual account to pay into. */
export function PlanPickerDialog({ open, onOpenChange, onCheckout }: PlanPickerDialogProps) {
  const { t } = useI18n();
  const [result, setResult] = React.useState<CheckoutOutput | null>(null);
  React.useEffect(() => {
    if (open) setResult(null);
  }, [open]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{result ? t("billing.va.title") : t("billing.catalog.title")}</DialogTitle>
          <DialogDescription>
            {result ? t("billing.catalog.success") : t("billing.catalog.description")}
          </DialogDescription>
        </DialogHeader>
        {result ? (
          <>
            <VirtualAccountPanel va={result.payment} />
            <DialogFooter>
              <Button onClick={() => onOpenChange(false)}>{t("billing.va.done")}</Button>
            </DialogFooter>
          </>
        ) : open ? (
          <CatalogForm
            onCancel={() => onOpenChange(false)}
            onDone={(out) => {
              setResult(out);
              onCheckout();
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function CatalogForm({
  onCancel,
  onDone,
}: {
  onCancel: () => void;
  onDone: (out: CheckoutOutput) => void;
}) {
  const { t } = useI18n();
  const load = React.useCallback((signal: AbortSignal) => api.billing.catalog(signal), []);
  const { state, reload } = useApiResource(load, t("billing.catalog.loadFailed"));
  if (state.kind === "loading") return <LoadingState rows={4} />;
  if (state.kind !== "ok") return <ErrorState message={state.message} onRetry={reload} />;
  return <CatalogChoice catalog={state.data} onCancel={onCancel} onDone={onDone} />;
}

function CatalogChoice({
  catalog,
  onCancel,
  onDone,
}: {
  catalog: BillingCatalogOutput;
  onCancel: () => void;
  onDone: (out: CheckoutOutput) => void;
}) {
  const { t } = useI18n();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const schema = React.useMemo(
    () =>
      z.object({
        planId: z.string().min(1, t("billing.catalog.planRequired")),
        billingCycle: z.enum(BILLING_CYCLES),
        bank: z.string().min(1, t("billing.catalog.bankRequired")),
      }),
    [t],
  );
  type Values = z.infer<typeof schema>;
  const recommended = catalog.suggestion?.enterprise ? "" : (catalog.suggestion?.planId ?? "");
  const firstBuyable = catalog.plans.find((p) => p.purchasable)?.id ?? "";
  const current = catalog.plans.find((p) => p.current && p.purchasable)?.id ?? "";
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      planId: recommended || current || firstBuyable,
      billingCycle: "monthly",
      bank: catalog.banks[0]?.key ?? "",
    },
  });
  const cycle = useWatch({ control, name: "billingCycle" });

  if (!catalog.onlinePayment) {
    return <EmptyState message={t("billing.catalog.offline")} />;
  }

  async function onSubmit(v: Values) {
    setServerError(null);
    try {
      onDone(await api.billing.checkout(v));
    } catch (err) {
      const message = applyApiErrors(err, setError, {
        fields: ["planId", "billingCycle", "bank"],
        fallback: t("common.actionFailed"),
      });
      setServerError(message);
      if (message) toast.error(message);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <fieldset className="space-y-2">
        <legend className="sr-only">{t("billing.catalog.title")}</legend>
        <ul className="grid gap-3 sm:grid-cols-2">
          {catalog.plans.map((p) => (
            <li key={p.id}>
              <PlanOption
                plan={p}
                cycle={cycle}
                employees={catalog.employeeCount}
                recommended={p.id === recommended}
                input={
                  <input
                    type="radio"
                    value={p.id}
                    disabled={!p.purchasable}
                    className="accent-primary mt-1 size-4"
                    {...register("planId")}
                  />
                }
              />
            </li>
          ))}
        </ul>
        <FieldError>{errors.planId?.message}</FieldError>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="checkout-cycle" label={t("billing.catalog.cycle")} required>
          <NativeSelect className="w-full" {...register("billingCycle")}>
            {BILLING_CYCLES.map((c) => (
              <NativeSelectOption key={c} value={c}>
                {t(`billing.cycle.${c}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </FormField>
        <FormField
          id="checkout-bank"
          label={t("billing.catalog.bank")}
          error={errors.bank?.message}
          hint={catalog.banks.length === 0 ? t("billing.catalog.noBanks") : undefined}
          required
        >
          <NativeSelect className="w-full" {...register("bank")}>
            {catalog.banks.map((b) => (
              <NativeSelectOption key={b.key} value={b.key}>
                {b.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </FormField>
      </div>
      <FieldError role="alert">{serverError}</FieldError>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={isSubmitting || catalog.banks.length === 0}>
          {isSubmitting ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
          {t("billing.catalog.pay")}
        </Button>
      </DialogFooter>
    </form>
  );
}

interface PlanOptionProps {
  plan: CatalogPlanOutput;
  cycle: string;
  employees: number;
  recommended: boolean;
  input: React.ReactNode;
}

function PlanOption({ plan, cycle, employees, recommended, input }: PlanOptionProps) {
  const { t, locale } = useI18n();
  const money = (v: number) => formatMoney(v, locale);
  const price =
    plan.kind === "free"
      ? t("billing.catalog.free")
      : plan.kind !== "self_serve"
        ? t("billing.catalog.contactSales")
        : cycle === "annual"
          ? t("billing.catalog.perYear", {
              price: money(plan.annualPrice),
              monthly: money(plan.annualMonthlyPrice),
            })
          : t("billing.catalog.perMonth", { price: money(plan.monthlyPrice) });
  return (
    <label
      className={cn(
        "flex h-full cursor-pointer gap-3 rounded-lg border p-4",
        "has-[:checked]:border-primary has-[:checked]:ring-primary/30 has-[:checked]:ring-2",
        "has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-70",
      )}
    >
      {input}
      <span className="flex-1 space-y-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{plan.name}</span>
          {plan.current ? <Badge variant="secondary">{t("billing.catalog.current")}</Badge> : null}
          {recommended ? <Badge variant="info">{t("billing.catalog.recommended")}</Badge> : null}
        </span>
        <span className="text-body block tabular-nums">{price}</span>
        {plan.kind === "self_serve" ? (
          <>
            <span className="text-small text-text-muted block">
              {t("billing.catalog.included", {
                count: formatNumber(plan.includedEmployees, locale),
              })}
              {" · "}
              {t("billing.catalog.overage", { price: money(plan.perEmployeePrice) })}
            </span>
            <span className="text-small text-text-muted block">
              {t("billing.catalog.costNow", {
                count: formatNumber(employees, locale),
                price: money(plan.monthlyCostNow),
              })}
            </span>
          </>
        ) : null}
        {plan.maxEmployees > 0 ? (
          <span className="text-small text-text-muted block">
            {t("billing.catalog.upTo", { count: formatNumber(plan.maxEmployees, locale) })}
          </span>
        ) : null}
        {!plan.fits && plan.kind !== "enterprise" ? (
          <span className="text-small text-danger block">{t("billing.catalog.tooSmall")}</span>
        ) : null}
      </span>
    </label>
  );
}
