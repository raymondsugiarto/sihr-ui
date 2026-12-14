"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import {
  OVERTIME_ROUNDING_MODES,
  OVERTIME_ROUNDING_STEPS,
  type OvertimeRulesOutput,
} from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { FieldError } from "@hr/ui/components/field-error";
import { FormField } from "@hr/ui/components/form-field";
import { Input } from "@hr/ui/components/input";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { PageHeader } from "@hr/ui/components/page-header";
import { ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import { formatHm, roundMinutes } from "@/lib/overtime";
import { overtimeRulesSchema, type OvertimeRulesValues } from "@/lib/schemas";

const FIELDS = [
  "minDurationMinutes",
  "maxHoursPerDay",
  "maxHoursPerMonth",
  "roundingMinutes",
  "roundingMode",
] as const;

function toValues(r: OvertimeRulesOutput): OvertimeRulesValues {
  return {
    minDurationMinutes: r.minDurationMinutes,
    maxHoursPerDay: r.maxHoursPerDay,
    maxHoursPerMonth: r.maxHoursPerMonth,
    roundingMinutes: r.roundingMinutes,
    roundingMode: r.roundingMode,
  };
}

/** Live example of the rounding rule: the step and mode in the form turn 50 minutes into … */
function RoundingExplanation({ step, mode }: { step: number; mode: "down" | "nearest" }) {
  const t = useT();
  if (step === 0)
    return <p className="text-small text-text-muted">{t("overtime.rules.explainNone")}</p>;
  const example = step === 60 ? 100 : step === 30 ? 50 : 52;
  return (
    <p className="text-small text-text-muted">
      {t("overtime.rules.explain", {
        example: formatHm(example),
        paid: formatHm(roundMinutes(example, step, mode)),
        step,
        mode: t(mode === "down" ? "overtime.rules.explainDown" : "overtime.rules.explainNearest"),
      })}
    </p>
  );
}

function RulesForm({ rules, canEdit }: { rules: OvertimeRulesOutput; canEdit: boolean }) {
  const t = useT();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isDefault, setIsDefault] = React.useState(rules.isDefault);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<OvertimeRulesValues>({
    resolver: zodResolver(overtimeRulesSchema),
    defaultValues: toValues(rules),
  });
  const step = useWatch({ control, name: "roundingMinutes" });
  const mode = useWatch({ control, name: "roundingMode" });

  async function onSubmit(values: OvertimeRulesValues) {
    setServerError(null);
    try {
      const out = await api.overtime.updateRules(values);
      reset(toValues(out));
      setIsDefault(out.isDefault);
      toast.success(t("overtime.rules.saved"));
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, { fields: FIELDS, fallback: t("overtime.rules.saveFailed") }),
      );
    }
  }

  const num = (name: (typeof FIELDS)[number]) => register(name, { valueAsNumber: true });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      {isDefault ? (
        <p className="text-small text-text-muted" role="status">
          {t("overtime.rules.defaultsNotice")}
        </p>
      ) : null}
      <fieldset disabled={!canEdit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{t("overtime.rules.limits")}</CardTitle>
            <CardDescription>{t("overtime.rules.limitsHint")}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <FormField
              id="minDurationMinutes"
              label={t("overtime.rules.minDuration")}
              hint={t("overtime.rules.minDurationHint")}
              error={errors.minDurationMinutes?.message}
              required
            >
              <Input type="number" min={0} max={480} {...num("minDurationMinutes")} />
            </FormField>
            <FormField
              id="maxHoursPerDay"
              label={t("overtime.rules.maxPerDay")}
              error={errors.maxHoursPerDay?.message}
              required
            >
              <Input type="number" min={1} max={24} {...num("maxHoursPerDay")} />
            </FormField>
            <FormField
              id="maxHoursPerMonth"
              label={t("overtime.rules.maxPerMonth")}
              error={errors.maxHoursPerMonth?.message}
              required
            >
              <Input type="number" min={1} max={744} {...num("maxHoursPerMonth")} />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("overtime.rules.rounding")}</CardTitle>
            <CardDescription>{t("overtime.rules.roundingHint")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="roundingMinutes"
                label={t("overtime.rules.step")}
                error={errors.roundingMinutes?.message}
                required
              >
                <NativeSelect className="w-full" {...num("roundingMinutes")}>
                  {OVERTIME_ROUNDING_STEPS.map((s) => (
                    <NativeSelectOption key={s} value={s}>
                      {s === 0
                        ? t("overtime.rules.stepNone")
                        : t("overtime.rules.stepMinutes", { n: s })}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField
                id="roundingMode"
                label={t("overtime.rules.mode")}
                error={errors.roundingMode?.message}
                required
              >
                <NativeSelect className="w-full" {...register("roundingMode")}>
                  {OVERTIME_ROUNDING_MODES.map((m) => (
                    <NativeSelectOption key={m} value={m}>
                      {t(m === "down" ? "overtime.rules.modeDown" : "overtime.rules.modeNearest")}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </FormField>
            </div>
            <RoundingExplanation step={Number(step)} mode={mode} />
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
        <p className="text-caption text-text-muted">{t("overtime.rules.readOnly")}</p>
      )}
    </form>
  );
}

/** FR-6.3 overtime rules: editable by admin / HR, read-only for managers. */
export function OvertimeRulesView() {
  const t = useT();
  const { can } = useAuth();
  const load = React.useCallback((signal: AbortSignal) => api.overtime.getRules(signal), []);
  const { state, reload } = useApiResource(load, t("overtime.rules.loadFailed"));
  return (
    <>
      <PageHeader title={t("nav.overtimeRules")} description={t("overtime.rules.description")} />
      {state.kind === "loading" ? (
        <LoadingState rows={6} />
      ) : state.kind === "forbidden" ? (
        <ForbiddenState message={state.message} />
      ) : state.kind !== "ok" ? (
        <ErrorState message={state.message} onRetry={reload} />
      ) : (
        <RulesForm rules={state.data} canEdit={can("overtime.manage")} />
      )}
    </>
  );
}
