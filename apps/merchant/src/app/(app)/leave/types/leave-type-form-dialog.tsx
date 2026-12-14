"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import type { LeaveTypeOutput } from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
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
import { Label } from "@hr/ui/components/label";
import { Switch } from "@hr/ui/components/switch";
import { Textarea } from "@hr/ui/components/textarea";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { api } from "@/lib/api";
import { leaveTypeSchema, type LeaveTypeValues } from "@/lib/schemas";

const EMPTY: LeaveTypeValues = {
  code: "",
  name: "",
  description: "",
  isPaid: true,
  defaultAnnualQuota: 12,
  requiresAttachment: false,
  allowHalfDay: true,
  isActive: true,
};

interface LeaveTypeFormDialogProps {
  leaveType: LeaveTypeOutput | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/** FR-5.1 create / edit a leave type (PUT sends the whole record). */
export function LeaveTypeFormDialog({
  leaveType,
  open,
  onOpenChange,
  onSaved,
}: LeaveTypeFormDialogProps) {
  const t = useT();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LeaveTypeValues>({ resolver: zodResolver(leaveTypeSchema), defaultValues: EMPTY });

  React.useEffect(() => {
    if (!open) return;
    reset(
      leaveType
        ? {
            code: leaveType.code,
            name: leaveType.name,
            description: leaveType.description,
            isPaid: leaveType.isPaid,
            defaultAnnualQuota: leaveType.defaultAnnualQuota,
            requiresAttachment: leaveType.requiresAttachment,
            allowHalfDay: leaveType.allowHalfDay,
            isActive: leaveType.isActive,
          }
        : EMPTY,
    );
    setServerError(null);
  }, [open, leaveType, reset]);

  async function onSubmit(values: LeaveTypeValues) {
    setServerError(null);
    try {
      if (leaveType) await api.leave.updateType(leaveType.id, values);
      else await api.leave.createType(values);
      toast.success(t("leave.types.saved", { name: values.name }));
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["code", "name", "description", "defaultAnnualQuota"],
          conflictField: "code",
          fallback: t("leave.types.saveFailed"),
        }),
      );
    }
  }

  const switches = [
    { name: "isPaid", id: "lt-paid", label: t("leave.types.isPaid") },
    { name: "requiresAttachment", id: "lt-attach", label: t("leave.types.requiresAttachment") },
    { name: "allowHalfDay", id: "lt-half", label: t("leave.types.allowHalfDay") },
    { name: "isActive", id: "lt-active", label: t("leave.types.active") },
  ] as const;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {leaveType ? t("leave.types.editTitle") : t("leave.types.newTitle")}
          </DialogTitle>
          <DialogDescription>{t("leave.types.formDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <FormField id="lt-code" label={t("master.code")} error={errors.code?.message} required>
            <Input className="font-mono" autoComplete="off" {...register("code")} />
          </FormField>
          <FormField id="lt-name" label={t("common.name")} error={errors.name?.message} required>
            <Input autoComplete="off" {...register("name")} />
          </FormField>
          <FormField
            id="lt-desc"
            label={t("master.descriptionLabel")}
            error={errors.description?.message}
            className="sm:col-span-2"
          >
            <Textarea rows={2} {...register("description")} />
          </FormField>
          <FormField
            id="lt-quota"
            label={t("leave.types.quota")}
            hint={t("leave.types.quotaHint")}
            error={errors.defaultAnnualQuota?.message}
            className="sm:col-span-2"
            required
          >
            <Input
              type="number"
              min={0}
              max={366}
              step={0.5}
              inputMode="decimal"
              {...register("defaultAnnualQuota", { valueAsNumber: true })}
            />
          </FormField>
          {switches.map((s) => (
            <Controller
              key={s.name}
              control={control}
              name={s.name}
              render={({ field }) => (
                <div className="flex items-center gap-3">
                  <Switch id={s.id} checked={field.value} onCheckedChange={field.onChange} />
                  <Label htmlFor={s.id}>{s.label}</Label>
                </div>
              )}
            />
          ))}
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
