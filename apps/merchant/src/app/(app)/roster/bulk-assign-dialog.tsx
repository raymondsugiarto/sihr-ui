"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import type { ChangeOutput, ShiftOutput } from "@hr/api/merchant";
import { diffDays } from "@hr/core/dates";
import { formatCivilDate } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Checkbox } from "@hr/ui/components/checkbox";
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
import { Label } from "@hr/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { api } from "@/lib/api";
import { MAX_RANGE_DAYS } from "@/lib/roster";
import { bulkAssignSchema, type BulkAssignValues } from "@/lib/schemas";

const WEEKDAY_REF = [
  "2026-11-30",
  "2026-12-01",
  "2026-12-02",
  "2026-12-03",
  "2026-12-04",
  "2026-12-05",
  "2026-12-06",
];

interface BulkAssignDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employeeIds: string[];
  defaultRange: { startDate: string; endDate: string };
  shifts: ShiftOutput[];
  onDone: (res: ChangeOutput) => void;
}

/** FR-4.2 bulk assign: selected employees × date range × weekdays. */
export function BulkAssignDialog({
  open,
  onOpenChange,
  employeeIds,
  defaultRange,
  shifts,
  onDone,
}: BulkAssignDialogProps) {
  const { t, locale } = useI18n();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const active = shifts.filter((s) => s.isActive);
  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BulkAssignValues>({
    resolver: zodResolver(bulkAssignSchema),
    defaultValues: {
      employeeIds: [],
      startDate: "",
      endDate: "",
      weekdays: [],
      type: "shift",
      shiftId: "",
      overwrite: false,
    },
  });

  React.useEffect(() => {
    if (!open) return;
    reset({
      employeeIds,
      startDate: defaultRange.startDate,
      endDate: defaultRange.endDate,
      weekdays: [1, 2, 3, 4, 5],
      type: "shift",
      shiftId: active[0]?.id ?? "",
      overwrite: false,
    });
    setServerError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const type = watch("type");

  async function onSubmit(v: BulkAssignValues) {
    setServerError(null);
    if (diffDays(v.startDate, v.endDate) + 1 > MAX_RANGE_DAYS) {
      setError("endDate", { message: t("roster.rangeTooLong", { max: MAX_RANGE_DAYS }) });
      return;
    }
    try {
      const res = await api.roster.bulkAssign({
        ...v,
        shiftId: v.type === "shift" ? v.shiftId : undefined,
        weekdays: v.weekdays.length === 7 ? [] : v.weekdays,
      });
      toast.success(
        t("roster.bulkDone", { created: res.created, updated: res.updated, skipped: res.skipped }),
      );
      onDone(res);
      onOpenChange(false);
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["employeeIds", "startDate", "endDate", "weekdays", "type", "shiftId"],
          fallback: t("roster.saveFailed"),
        }),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("roster.bulkAssign")}</DialogTitle>
          <DialogDescription>
            {t("roster.bulkDescription", { count: employeeIds.length })}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <FieldError>{errors.employeeIds?.message}</FieldError>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="bulk-start"
              label={t("common.from")}
              error={errors.startDate?.message}
              required
            >
              <Input type="date" {...register("startDate")} />
            </FormField>
            <FormField
              id="bulk-end"
              label={t("common.to")}
              error={errors.endDate?.message}
              required
            >
              <Input type="date" {...register("endDate")} />
            </FormField>
          </div>
          <fieldset>
            <legend className="pb-2 text-sm font-medium">{t("roster.weekdays")}</legend>
            <Controller
              control={control}
              name="weekdays"
              render={({ field }) => (
                <div className="flex flex-wrap gap-2">
                  {WEEKDAY_REF.map((ref, i) => {
                    const day = i + 1;
                    return (
                      <Label
                        key={day}
                        className="flex min-h-10 items-center gap-2 rounded-md border px-3"
                      >
                        <Checkbox
                          checked={field.value.includes(day)}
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
            <p className="text-caption text-text-muted pt-1">{t("roster.weekdaysHint")}</p>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="bulk-type"
              label={t("roster.assignmentType")}
              error={errors.type?.message}
            >
              <NativeSelect className="w-full" {...register("type")}>
                <NativeSelectOption value="shift">{t("roster.shift")}</NativeSelectOption>
                <NativeSelectOption value="day_off">{t("roster.dayOff")}</NativeSelectOption>
                <NativeSelectOption value="holiday">{t("roster.holiday")}</NativeSelectOption>
              </NativeSelect>
            </FormField>
            {type === "shift" ? (
              <FormField
                id="bulk-shift"
                label={t("roster.shift")}
                error={errors.shiftId?.message}
                required
              >
                <NativeSelect className="w-full" {...register("shiftId")}>
                  <NativeSelectOption value="">—</NativeSelectOption>
                  {active.map((s) => (
                    <NativeSelectOption key={s.id} value={s.id}>
                      {s.code} · {s.startTime}–{s.endTime}
                      {s.crossesMidnight ? " +1" : ""}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </FormField>
            ) : null}
          </div>
          <Controller
            control={control}
            name="overwrite"
            render={({ field }) => (
              <Label className="flex min-h-10 items-center gap-2">
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(c) => field.onChange(c === true)}
                />
                {t("roster.overwrite")}
              </Label>
            )}
          />
          <FieldError role="alert">{serverError}</FieldError>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={isSubmitting || employeeIds.length === 0}>
              {isSubmitting ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
              {t("roster.assign")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
