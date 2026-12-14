"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import type { SettingOutput } from "@hr/api/merchant";
import { useI18n, useT } from "@hr/core/i18n";
import { formatCivilDate } from "@hr/core/format";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { Checkbox } from "@hr/ui/components/checkbox";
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
import { useTenant } from "@/components/tenant-provider";
import { api } from "@/lib/api";
import { settingsSchema, type SettingsValues } from "@/lib/schemas";
import { timezoneOptions } from "@/lib/timezones";

/** 2026-11-30 is a Monday: index i → ISO weekday i+1. */
const WEEKDAY_REF = [
  "2026-11-30",
  "2026-12-01",
  "2026-12-02",
  "2026-12-03",
  "2026-12-04",
  "2026-12-05",
  "2026-12-06",
];

const NUMBER_FIELDS = [
  "lateGraceMinutes",
  "earlyLeaveGraceMinutes",
  "maxAccuracyMeters",
  "clockInWindowMinutes",
  "maxDailyHours",
  "maxWeeklyHours",
  "minRestHours",
] as const;

function toValues(s: SettingOutput): SettingsValues {
  const { updatedAt: _u, ...rest } = s;
  return { ...rest, workingDays: [...rest.workingDays].sort() };
}

function SettingsForm({ settings, canEdit }: { settings: SettingOutput; canEdit: boolean }) {
  const { t, locale } = useI18n();
  const { setSettings } = useTenant();
  const zones = React.useMemo(() => timezoneOptions(), []);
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
    defaultValues: toValues(settings),
  });

  async function onSubmit(values: SettingsValues) {
    setServerError(null);
    try {
      const out = await api.tenant.updateSettings(values);
      setSettings(out);
      reset(toValues(out));
      toast.success(t("settings.saved"));
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: [
            "timezone",
            "locale",
            "workingDays",
            "lowAccuracyAction",
            "mockLocationAction",
            "approverMode",
            ...NUMBER_FIELDS,
          ],
          fallback: t("settings.saveFailed"),
        }),
      );
    }
  }

  const num = (name: (typeof NUMBER_FIELDS)[number]) => register(name, { valueAsNumber: true });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      <fieldset disabled={!canEdit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{t("settings.general")}</CardTitle>
            <CardDescription>{t("settings.generalHint")}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="timezone"
              label={t("settings.timezone")}
              error={errors.timezone?.message}
              required
            >
              <NativeSelect className="w-full" {...register("timezone")}>
                {zones.map((z) => (
                  <NativeSelectOption key={z} value={z}>
                    {z}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            <FormField
              id="locale"
              label={t("settings.locale")}
              error={errors.locale?.message}
              required
            >
              <NativeSelect className="w-full" {...register("locale")}>
                <NativeSelectOption value="en">English</NativeSelectOption>
                <NativeSelectOption value="id">Bahasa Indonesia</NativeSelectOption>
              </NativeSelect>
            </FormField>
            <fieldset className="sm:col-span-2">
              <legend className="pb-2 text-sm font-medium">{t("settings.workingDays")}</legend>
              <Controller
                control={control}
                name="workingDays"
                render={({ field }) => (
                  <div className="flex flex-wrap gap-3">
                    {WEEKDAY_REF.map((ref, i) => {
                      const day = i + 1;
                      const checked = field.value.includes(day);
                      return (
                        <Label
                          key={day}
                          className="flex min-h-10 items-center gap-2 rounded-md border px-3"
                        >
                          <Checkbox
                            checked={checked}
                            disabled={!canEdit}
                            onCheckedChange={(c) =>
                              field.onChange(
                                c
                                  ? [...field.value, day].sort()
                                  : field.value.filter((d) => d !== day),
                              )
                            }
                          />
                          {formatCivilDate(ref, locale, "weekday")}
                        </Label>
                      );
                    })}
                  </div>
                )}
              />
              <FieldError className="pt-2">{errors.workingDays?.message}</FieldError>
            </fieldset>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("settings.attendance")}</CardTitle>
            <CardDescription>{t("settings.attendanceHint")}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField
              id="lateGraceMinutes"
              label={t("settings.lateGrace")}
              error={errors.lateGraceMinutes?.message}
            >
              <Input type="number" min={0} max={240} {...num("lateGraceMinutes")} />
            </FormField>
            <FormField
              id="earlyLeaveGraceMinutes"
              label={t("settings.earlyLeaveGrace")}
              error={errors.earlyLeaveGraceMinutes?.message}
            >
              <Input type="number" min={0} max={240} {...num("earlyLeaveGraceMinutes")} />
            </FormField>
            <FormField
              id="clockInWindowMinutes"
              label={t("settings.clockInWindow")}
              error={errors.clockInWindowMinutes?.message}
              hint={t("settings.clockInWindowHint")}
            >
              <Input type="number" min={0} max={720} {...num("clockInWindowMinutes")} />
            </FormField>
            <FormField
              id="maxAccuracyMeters"
              label={t("settings.maxAccuracy")}
              error={errors.maxAccuracyMeters?.message}
            >
              <Input type="number" min={5} max={5000} {...num("maxAccuracyMeters")} />
            </FormField>
            <FormField id="lowAccuracyAction" label={t("settings.lowAccuracyAction")}>
              <NativeSelect className="w-full" {...register("lowAccuracyAction")}>
                <NativeSelectOption value="pending">
                  {t("settings.actionPending")}
                </NativeSelectOption>
                <NativeSelectOption value="reject">{t("settings.actionReject")}</NativeSelectOption>
              </NativeSelect>
            </FormField>
            <FormField id="mockLocationAction" label={t("settings.mockLocationAction")}>
              <NativeSelect className="w-full" {...register("mockLocationAction")}>
                <NativeSelectOption value="pending">
                  {t("settings.actionPending")}
                </NativeSelectOption>
                <NativeSelectOption value="reject">{t("settings.actionReject")}</NativeSelectOption>
              </NativeSelect>
            </FormField>
            <FormField id="approverMode" label={t("settings.approverMode")}>
              <NativeSelect className="w-full" {...register("approverMode")}>
                <NativeSelectOption value="manager_or_hr">
                  {t("settings.approverManagerOrHr")}
                </NativeSelectOption>
                <NativeSelectOption value="hr_only">
                  {t("settings.approverHrOnly")}
                </NativeSelectOption>
              </NativeSelect>
            </FormField>
            <Controller
              control={control}
              name="deviceBindingEnabled"
              render={({ field }) => (
                <div className="flex items-center gap-3 sm:col-span-2">
                  <Switch
                    id="deviceBindingEnabled"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={!canEdit}
                  />
                  <Label htmlFor="deviceBindingEnabled">{t("settings.deviceBinding")}</Label>
                </div>
              )}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("settings.roster")}</CardTitle>
            <CardDescription>{t("settings.rosterHint")}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <FormField
              id="maxDailyHours"
              label={t("settings.maxDailyHours")}
              error={errors.maxDailyHours?.message}
            >
              <Input type="number" min={1} max={24} {...num("maxDailyHours")} />
            </FormField>
            <FormField
              id="maxWeeklyHours"
              label={t("settings.maxWeeklyHours")}
              error={errors.maxWeeklyHours?.message}
            >
              <Input type="number" min={1} max={168} {...num("maxWeeklyHours")} />
            </FormField>
            <FormField
              id="minRestHours"
              label={t("settings.minRestHours")}
              error={errors.minRestHours?.message}
            >
              <Input type="number" min={0} max={24} {...num("minRestHours")} />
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
        <p className="text-caption text-text-muted">{t("common.readOnlyAdmin")}</p>
      )}
    </form>
  );
}

export function SettingsView() {
  const t = useT();
  const { can } = useAuth();
  const load = React.useCallback((signal: AbortSignal) => api.tenant.getSettings(signal), []);
  const { state, reload } = useApiResource(load, t("settings.loadFailed"));
  return (
    <>
      <PageHeader title={t("nav.settings")} description={t("settings.description")} />
      {state.kind === "loading" ? (
        <LoadingState rows={8} />
      ) : state.kind === "forbidden" ? (
        <ForbiddenState message={state.message} />
      ) : state.kind !== "ok" ? (
        <ErrorState message={state.message} onRetry={reload} />
      ) : (
        <SettingsForm settings={state.data} canEdit={can("settings.write")} />
      )}
    </>
  );
}
