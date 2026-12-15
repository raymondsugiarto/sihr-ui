"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { WORKING_DAY_BASES, type PayrollSettingsOutput } from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { FieldError } from "@hr/ui/components/field-error";
import { FormField } from "@hr/ui/components/form-field";
import { Input } from "@hr/ui/components/input";
import { Label } from "@hr/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { PageHeader } from "@hr/ui/components/page-header";
import { ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { Switch } from "@hr/ui/components/switch";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import { settingsSchema, type PayrollSettingsValues } from "@/lib/payroll";

const FIELDS = [
  "payDay",
  "workingDayBasis",
  "fixedWorkingDays",
  "overtimeDivisor",
  "overtimeFirstHourPercent",
  "overtimeNextHourPercent",
] as const;

function toValues(s: PayrollSettingsOutput): PayrollSettingsValues {
  return {
    payDay: s.payDay,
    workingDayBasis: s.workingDayBasis,
    fixedWorkingDays: s.fixedWorkingDays,
    overtimeDivisor: s.overtimeDivisor,
    overtimeFirstHourPercent: s.overtimeFirstHourPercent,
    overtimeNextHourPercent: s.overtimeNextHourPercent,
    deductUnpaidLeave: s.deductUnpaidLeave,
    deductAbsent: s.deductAbsent,
  };
}

function SettingsForm({
  settings,
  canEdit,
}: {
  settings: PayrollSettingsOutput;
  canEdit: boolean;
}) {
  const t = useT();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isDefault, setIsDefault] = React.useState(settings.isDefault);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<PayrollSettingsValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: toValues(settings),
  });

  async function onSubmit(values: PayrollSettingsValues) {
    setServerError(null);
    try {
      const out = await api.payroll.updateSettings(values);
      reset(toValues(out));
      setIsDefault(out.isDefault);
      toast.success(t("payroll.settings.saved"));
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: FIELDS,
          fallback: t("payroll.settings.saveFailed"),
        }),
      );
    }
  }

  const num = (name: (typeof FIELDS)[number]) => register(name, { valueAsNumber: true });
  const switches = [
    {
      name: "deductUnpaidLeave",
      id: "ps-unpaid",
      label: t("payroll.settings.deductUnpaidLeave"),
      hint: t("payroll.settings.deductUnpaidLeaveHint"),
    },
    {
      name: "deductAbsent",
      id: "ps-absent",
      label: t("payroll.settings.deductAbsent"),
      hint: t("payroll.settings.deductAbsentHint"),
    },
  ] as const;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      {isDefault ? (
        <p className="text-small text-text-muted" role="status">
          {t("payroll.settings.defaultsNotice")}
        </p>
      ) : null}
      <fieldset disabled={!canEdit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{t("payroll.settings.cycle")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="ps-payday"
              label={t("payroll.settings.payDay")}
              hint={t("payroll.settings.payDayHint")}
              error={errors.payDay?.message}
              required
            >
              <Input type="number" min={1} max={31} {...num("payDay")} />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("payroll.settings.workingDays")}</CardTitle>
            <CardDescription>{t("payroll.settings.workingDaysHint")}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="ps-basis"
              label={t("payroll.settings.basis")}
              hint={t("payroll.settings.basisHint")}
              error={errors.workingDayBasis?.message}
              required
            >
              <NativeSelect className="w-full" {...register("workingDayBasis")}>
                {WORKING_DAY_BASES.map((b) => (
                  <NativeSelectOption key={b} value={b}>
                    {t(
                      b === "roster"
                        ? "payroll.settings.basisRoster"
                        : "payroll.settings.basisFixed",
                    )}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            <FormField
              id="ps-fixed"
              label={t("payroll.settings.fixedDays")}
              hint={t("payroll.settings.fixedDaysHint")}
              error={errors.fixedWorkingDays?.message}
              required
            >
              <Input type="number" min={1} max={31} {...num("fixedWorkingDays")} />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("payroll.settings.overtime")}</CardTitle>
            <CardDescription>{t("payroll.settings.overtimeHint")}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <FormField
              id="ps-divisor"
              label={t("payroll.settings.divisor")}
              hint={t("payroll.settings.divisorHint")}
              error={errors.overtimeDivisor?.message}
              required
            >
              <Input type="number" min={1} max={744} {...num("overtimeDivisor")} />
            </FormField>
            <FormField
              id="ps-first"
              label={t("payroll.settings.firstHour")}
              hint={t("payroll.settings.firstHourHint")}
              error={errors.overtimeFirstHourPercent?.message}
              required
            >
              <Input type="number" min={100} max={1000} {...num("overtimeFirstHourPercent")} />
            </FormField>
            <FormField
              id="ps-next"
              label={t("payroll.settings.nextHour")}
              hint={t("payroll.settings.nextHourHint")}
              error={errors.overtimeNextHourPercent?.message}
              required
            >
              <Input type="number" min={100} max={1000} {...num("overtimeNextHourPercent")} />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("payroll.settings.deductions")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {switches.map((s) => (
              <Controller
                key={s.name}
                control={control}
                name={s.name}
                render={({ field }) => (
                  <div className="flex items-start gap-3">
                    <Switch id={s.id} checked={field.value} onCheckedChange={field.onChange} />
                    <div className="flex flex-col gap-1">
                      <Label htmlFor={s.id}>{s.label}</Label>
                      <p className="text-caption text-text-muted">{s.hint}</p>
                    </div>
                  </div>
                )}
              />
            ))}
          </CardContent>
        </Card>
      </fieldset>
      <FieldError role="alert">{serverError}</FieldError>
      {canEdit ? (
        <Button type="submit" disabled={isSubmitting || (!isDirty && !isDefault)}>
          {isSubmitting ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
          {t("common.saveChanges")}
        </Button>
      ) : (
        <p className="text-caption text-text-muted">{t("payroll.settings.readOnly")}</p>
      )}
    </form>
  );
}

/** Payroll rules: pay day, working-day basis, overtime rates and deduction switches. */
export function PayrollSettingsView() {
  const t = useT();
  const { can } = useAuth();
  const load = React.useCallback((signal: AbortSignal) => api.payroll.getSettings(signal), []);
  const { state, reload } = useApiResource(load, t("payroll.settings.loadFailed"));
  return (
    <>
      <PageHeader
        title={t("nav.payrollSettings")}
        description={t("payroll.settings.description")}
      />
      {state.kind === "loading" ? (
        <LoadingState rows={6} />
      ) : state.kind === "forbidden" ? (
        <ForbiddenState message={state.message} />
      ) : state.kind !== "ok" ? (
        <ErrorState message={state.message} onRetry={reload} />
      ) : (
        <SettingsForm settings={state.data} canEdit={can("payroll.manage")} />
      )}
    </>
  );
}
