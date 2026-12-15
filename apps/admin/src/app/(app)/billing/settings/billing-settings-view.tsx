"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@hr/ui/components/card";
import { FieldError } from "@hr/ui/components/field-error";
import { FormField } from "@hr/ui/components/form-field";
import { Input } from "@hr/ui/components/input";
import { Label } from "@hr/ui/components/label";
import { PageHeader } from "@hr/ui/components/page-header";
import { ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { Switch } from "@hr/ui/components/switch";
import { Textarea } from "@hr/ui/components/textarea";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import type { BillingSettingsOutput } from "@hr/api/platform";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import { settingsSchema, type SettingsValues } from "@/lib/billing";
import { formatInstant } from "@/lib/format";

const FIELDS = [
  "sellerName",
  "sellerAddress",
  "sellerTaxId",
  "bankName",
  "bankAccountNumber",
  "bankAccountHolder",
  "paymentInstructions",
  "taxPercent",
  "dueDays",
  "invoicePrefix",
] as const;

function SettingsForm({
  settings,
  onSaved,
}: {
  settings: BillingSettingsOutput;
  onSaved: (s: BillingSettingsOutput) => void;
}) {
  const { t, locale } = useI18n();
  const { can } = useAuth();
  const readOnly = !can("billing.write");
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: settings,
  });

  async function onSubmit(raw: SettingsValues) {
    const v = settingsSchema.parse(raw);
    setServerError(null);
    try {
      const out = await api.billing.settings.update(v);
      toast.success(t("admin.billing.settings.saved"));
      reset(out);
      onSaved(out);
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: FIELDS,
          fallback: t("admin.billing.settings.saveFailed"),
        }),
      );
    }
  }

  const num = t("admin.billing.settings.numberInvalid");
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-6">
      <fieldset disabled={readOnly || isSubmitting} className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{t("admin.billing.settings.seller")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="s-name"
              label={t("admin.billing.settings.sellerName")}
              error={errors.sellerName?.message}
              required
            >
              <Input maxLength={255} autoComplete="off" {...register("sellerName")} />
            </FormField>
            <FormField
              id="s-taxid"
              label={t("admin.billing.settings.sellerTaxId")}
              error={errors.sellerTaxId?.message}
            >
              <Input maxLength={50} autoComplete="off" {...register("sellerTaxId")} />
            </FormField>
            <FormField
              id="s-address"
              label={t("admin.billing.settings.sellerAddress")}
              error={errors.sellerAddress?.message}
              className="sm:col-span-2"
            >
              <Textarea rows={3} maxLength={1000} {...register("sellerAddress")} />
            </FormField>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t("admin.billing.settings.bank")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <FormField
              id="s-bank"
              label={t("admin.billing.settings.bankName")}
              error={errors.bankName?.message}
            >
              <Input maxLength={100} autoComplete="off" {...register("bankName")} />
            </FormField>
            <FormField
              id="s-account"
              label={t("admin.billing.settings.bankAccountNumber")}
              error={errors.bankAccountNumber?.message}
            >
              <Input maxLength={50} autoComplete="off" {...register("bankAccountNumber")} />
            </FormField>
            <FormField
              id="s-holder"
              label={t("admin.billing.settings.bankAccountHolder")}
              error={errors.bankAccountHolder?.message}
            >
              <Input maxLength={255} autoComplete="off" {...register("bankAccountHolder")} />
            </FormField>
            <FormField
              id="s-instructions"
              label={t("admin.billing.settings.paymentInstructions")}
              hint={t("admin.billing.settings.paymentInstructionsHint")}
              error={errors.paymentInstructions?.message}
              className="sm:col-span-3"
            >
              <Textarea rows={3} maxLength={2000} {...register("paymentInstructions")} />
            </FormField>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t("admin.billing.settings.tax")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Controller
              control={control}
              name="taxEnabled"
              render={({ field }) => (
                <div className="flex flex-col gap-2 sm:col-span-2">
                  <div className="flex items-center gap-3">
                    <Switch
                      id="s-tax-enabled"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                    <Label htmlFor="s-tax-enabled">{t("admin.billing.settings.taxEnabled")}</Label>
                  </div>
                  <p className="text-caption text-text-muted">
                    {t("admin.billing.settings.taxEnabledHint")}
                  </p>
                </div>
              )}
            />
            <FormField
              id="s-tax"
              label={t("admin.billing.settings.taxPercent")}
              hint={t("admin.billing.settings.taxPercentHint")}
              error={errors.taxPercent ? num : undefined}
            >
              <Input
                type="number"
                min={0}
                max={100}
                step="0.01"
                {...register("taxPercent", { valueAsNumber: true })}
              />
            </FormField>
            <FormField
              id="s-due"
              label={t("admin.billing.settings.dueDays")}
              hint={t("admin.billing.settings.dueDaysHint")}
              error={errors.dueDays ? num : undefined}
            >
              <Input
                type="number"
                min={0}
                max={365}
                step={1}
                {...register("dueDays", { valueAsNumber: true })}
              />
            </FormField>
            <FormField
              id="s-prefix"
              label={t("admin.billing.settings.invoicePrefix")}
              hint={t("admin.billing.settings.invoicePrefixHint")}
              error={errors.invoicePrefix ? t("admin.billing.settings.prefixInvalid") : undefined}
              required
            >
              <Input
                maxLength={10}
                autoComplete="off"
                className="font-mono uppercase"
                {...register("invoicePrefix")}
              />
            </FormField>
          </CardContent>
        </Card>
      </fieldset>
      <FieldError role="alert">{serverError}</FieldError>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-caption text-text-muted">
          {t("admin.billing.settings.updatedAt", {
            date: formatInstant(settings.updatedAt, locale),
          })}
        </p>
        {readOnly ? null : (
          <Button type="submit" disabled={isSubmitting || !isDirty}>
            {isSubmitting ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
            {t("common.saveChanges")}
          </Button>
        )}
      </div>
    </form>
  );
}

export function BillingSettingsView() {
  const { t } = useI18n();
  const load = React.useCallback((signal: AbortSignal) => api.billing.settings.get(signal), []);
  const { state, reload, setState } = useApiResource(load, t("admin.billing.settings.loadFailed"));
  return (
    <>
      <PageHeader
        title={t("admin.nav.billingSettings")}
        description={t("admin.billing.settings.description")}
      />
      {state.kind === "loading" ? (
        <LoadingState rows={6} />
      ) : state.kind === "forbidden" ? (
        <ForbiddenState message={state.message} />
      ) : state.kind === "error" || state.kind === "notFound" ? (
        <ErrorState message={state.message} onRetry={reload} />
      ) : (
        <SettingsForm
          key={state.data.updatedAt}
          settings={state.data}
          onSaved={(s) => setState({ kind: "ok", data: s })}
        />
      )}
    </>
  );
}
