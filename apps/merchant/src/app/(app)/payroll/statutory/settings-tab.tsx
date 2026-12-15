"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import type { StatutorySettingsOutput } from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { FieldError } from "@hr/ui/components/field-error";
import { FormField } from "@hr/ui/components/form-field";
import { Input } from "@hr/ui/components/input";
import { Label } from "@hr/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { Switch } from "@hr/ui/components/switch";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { api } from "@/lib/api";
import {
  settingsPayload,
  settingsToValues,
  statutorySettingsSchema,
  type StatutorySettingsValues,
} from "@/lib/statutory";

const FIELDS = [
  "jkkRatePercent",
  "nonNpwpSurchargePercent",
  "biayaJabatanPercent",
  "biayaJabatanMonthlyCap",
  "umkFloor",
] as const;

interface SettingsTabProps {
  settings: StatutorySettingsOutput;
  canEdit: boolean;
  onSettings: (s: StatutorySettingsOutput) => void;
}

/** The statutory switches and parameters (JKK risk class, non-NPWP surcharge, biaya jabatan). */
export function SettingsTab({ settings, canEdit, onSettings }: SettingsTabProps) {
  const t = useT();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<StatutorySettingsValues>({
    resolver: zodResolver(statutorySettingsSchema),
    defaultValues: settingsToValues(settings),
  });

  async function onSubmit(values: StatutorySettingsValues) {
    setServerError(null);
    try {
      const out = await api.payroll.updateStatutorySettings(settingsPayload(values));
      reset(settingsToValues(out));
      onSettings(out);
      toast.success(t("payroll.statutory.settings.saved"));
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: FIELDS,
          fallback: t("payroll.statutory.settings.saveFailed"),
        }),
      );
    }
  }

  const switches = [
    ["statutoryEnabled", "ss-enabled", "payroll.statutory.enabled.label", null],
    [
      "includeEmployerBpjsAsTaxable",
      "ss-taxable",
      "payroll.statutory.settings.employerTaxable",
      "payroll.statutory.settings.employerTaxableHint",
    ],
    [
      "nonNpwpSurchargeEnabled",
      "ss-surcharge",
      "payroll.statutory.settings.surcharge",
      "payroll.statutory.settings.surchargeHint",
    ],
  ] as const;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <fieldset disabled={!canEdit} className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>{t("payroll.statutory.settings.switches")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {switches.map(([name, id, label, hint]) => (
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
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("payroll.statutory.settings.parameters")}</CardTitle>
            <CardDescription>{t("payroll.statutory.settings.parametersHint")}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="ss-jkk"
              label={t("payroll.statutory.settings.jkk")}
              hint={t("payroll.statutory.settings.jkkHint")}
              error={errors.jkkRatePercent?.message}
              required
            >
              <NativeSelect
                className="w-full"
                {...register("jkkRatePercent", { valueAsNumber: true })}
              >
                {settings.jkkRiskClasses.map((c) => (
                  <NativeSelectOption key={c} value={c}>
                    {c}%
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            <FormField
              id="ss-surcharge-pct"
              label={t("payroll.statutory.settings.surchargePercent")}
              error={errors.nonNpwpSurchargePercent?.message}
            >
              <Input
                type="number"
                step="any"
                min={0}
                max={100}
                {...register("nonNpwpSurchargePercent", { valueAsNumber: true })}
              />
            </FormField>
            <FormField
              id="ss-bj-pct"
              label={t("payroll.statutory.settings.biayaJabatanPercent")}
              error={errors.biayaJabatanPercent?.message}
            >
              <Input
                type="number"
                step="any"
                min={0}
                max={100}
                {...register("biayaJabatanPercent", { valueAsNumber: true })}
              />
            </FormField>
            <FormField
              id="ss-bj-cap"
              label={t("payroll.statutory.settings.biayaJabatanCap")}
              error={errors.biayaJabatanMonthlyCap?.message}
            >
              <Input
                type="number"
                min={0}
                step={1}
                {...register("biayaJabatanMonthlyCap", { valueAsNumber: true })}
              />
            </FormField>
            <FormField
              id="ss-umk"
              label={t("payroll.statutory.settings.umk")}
              hint={t("payroll.statutory.settings.umkHint")}
              error={errors.umkFloor?.message}
            >
              <Input inputMode="numeric" autoComplete="off" {...register("umkFloor")} />
            </FormField>
          </CardContent>
        </Card>
      </fieldset>
      <FieldError role="alert">{serverError}</FieldError>
      {canEdit ? (
        <Button type="submit" disabled={isSubmitting || !isDirty}>
          {isSubmitting ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
          {t("common.saveChanges")}
        </Button>
      ) : (
        <p className="text-caption text-text-muted">{t("payroll.statutory.readOnly")}</p>
      )}
    </form>
  );
}
