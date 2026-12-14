"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import type { LeaveTypeOutput } from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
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
import { SearchSelect, type SelectOption } from "@hr/ui/components/search-select";
import { Textarea } from "@hr/ui/components/textarea";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { useEmployeeOptions } from "@/hooks/use-employee-options";
import { api } from "@/lib/api";
import { leaveOnBehalfSchema, type LeaveOnBehalfValues } from "@/lib/schemas";

const FIELDS = [
  "employeeId",
  "leaveTypeId",
  "startDate",
  "endDate",
  "startHalfDay",
  "endHalfDay",
  "reason",
  "approve",
] as const;

/** HR / tenant admin files a leave request for an employee, optionally approving it in one step. */
export function FileLeaveDialog({
  open,
  onOpenChange,
  types,
  today,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  types: LeaveTypeOutput[];
  today: string;
  onSaved: () => void;
}) {
  const t = useT();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [employee, setEmployee] = React.useState<SelectOption | null>(null);
  const [file, setFile] = React.useState<File | null>(null);
  const employees = useEmployeeOptions({ status: "active" });
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<LeaveOnBehalfValues>({
    resolver: zodResolver(leaveOnBehalfSchema),
    defaultValues: {
      employeeId: "",
      leaveTypeId: "",
      startDate: today,
      endDate: today,
      startHalfDay: false,
      endHalfDay: false,
      reason: "",
      approve: true,
    },
  });

  React.useEffect(() => {
    if (!open) return;
    setEmployee(null);
    setFile(null);
    setServerError(null);
    reset({
      employeeId: "",
      leaveTypeId: "",
      startDate: today,
      endDate: today,
      startHalfDay: false,
      endHalfDay: false,
      reason: "",
      approve: true,
    });
  }, [open, today, reset]);

  const typeId = watch("leaveTypeId");
  const allowsHalf = types.find((lt) => lt.id === typeId)?.allowHalfDay ?? false;
  const needsFile = types.find((lt) => lt.id === typeId)?.requiresAttachment ?? false;

  async function onSubmit(values: LeaveOnBehalfValues) {
    setServerError(null);
    if (needsFile && !file) {
      setError("root", { message: t("leave.attachmentRequired") });
      setServerError(t("leave.attachmentRequired"));
      return;
    }
    try {
      const out = await api.leave.createRequest({
        ...values,
        startHalfDay: allowsHalf && values.startHalfDay,
        endHalfDay: allowsHalf && values.endHalfDay,
        file: file ?? undefined,
      });
      toast.success(t("leave.onBehalf.done", { name: out.employeeName }));
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: [...FIELDS],
          fallback: t("leave.onBehalf.failed"),
        }),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("leave.onBehalf.title")}</DialogTitle>
          <DialogDescription>{t("leave.onBehalf.description")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="fl-employee"
            label={t("leave.employee")}
            error={errors.employeeId?.message}
            className="sm:col-span-2"
            required
          >
            <SearchSelect
              options={employees.options}
              value={employee}
              onChange={(o) => {
                setEmployee(o);
                setValue("employeeId", o?.value ?? "", { shouldValidate: true });
              }}
              onSearch={employees.setQuery}
              placeholder={t("leave.searchEmployee")}
              emptyText={t("common.noResults")}
            />
          </FormField>
          <FormField
            id="fl-type"
            label={t("leave.type")}
            error={errors.leaveTypeId?.message}
            className="sm:col-span-2"
            required
          >
            <NativeSelect {...register("leaveTypeId")}>
              <NativeSelectOption value="">—</NativeSelectOption>
              {types
                .filter((lt) => lt.isActive)
                .map((lt) => (
                  <NativeSelectOption key={lt.id} value={lt.id}>
                    {lt.name}
                  </NativeSelectOption>
                ))}
            </NativeSelect>
          </FormField>
          <FormField
            id="fl-start"
            label={t("leave.onBehalf.start")}
            error={errors.startDate?.message}
            required
          >
            <Input type="date" {...register("startDate")} />
          </FormField>
          <FormField
            id="fl-end"
            label={t("leave.onBehalf.end")}
            error={errors.endDate?.message}
            required
          >
            <Input type="date" {...register("endDate")} />
          </FormField>
          {allowsHalf ? (
            <div className="space-y-1 sm:col-span-2">
              <Label className="flex min-h-10 items-center gap-2">
                <Checkbox
                  checked={watch("startHalfDay")}
                  onCheckedChange={(c) => setValue("startHalfDay", c === true)}
                />
                {t("leave.halfDayStart")}
              </Label>
              <Label className="flex min-h-10 items-center gap-2">
                <Checkbox
                  checked={watch("endHalfDay")}
                  onCheckedChange={(c) => setValue("endHalfDay", c === true)}
                />
                {t("leave.halfDayEnd")}
              </Label>
            </div>
          ) : null}
          <FormField
            id="fl-reason"
            label={t("leave.reason")}
            error={errors.reason?.message}
            className="sm:col-span-2"
            required
          >
            <Textarea rows={2} {...register("reason")} />
          </FormField>
          <FormField
            id="fl-file"
            label={t("leave.onBehalf.file")}
            error={errors.root?.message}
            className="sm:col-span-2"
            required={needsFile}
          >
            <Input
              type="file"
              accept="application/pdf,image/jpeg,image/png"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </FormField>
          <div className="space-y-1 sm:col-span-2">
            <Label className="flex min-h-10 items-center gap-2">
              <Checkbox
                checked={watch("approve")}
                onCheckedChange={(c) => setValue("approve", c === true)}
              />
              {t("leave.onBehalf.approve")}
            </Label>
            <p className="text-small text-text-muted ml-6">{t("leave.onBehalf.approveHint")}</p>
          </div>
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
