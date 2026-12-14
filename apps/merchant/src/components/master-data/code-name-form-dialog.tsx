"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import type { DepartmentOutput } from "@hr/api/merchant";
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
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { Textarea } from "@hr/ui/components/textarea";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { api } from "@/lib/api";
import { positionSchema } from "@/lib/schemas";
import type { CodeNameKind, CodeNameRecord } from "./code-name-view";

type Values = z.infer<typeof positionSchema>;

interface CodeNameFormDialogProps {
  kind: CodeNameKind;
  /** Record to edit, or null to create. */
  record: CodeNameRecord | null;
  departments: DepartmentOutput[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function CodeNameFormDialog({
  kind,
  record,
  departments,
  open,
  onOpenChange,
  onSaved,
}: CodeNameFormDialogProps) {
  const t = useT();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(positionSchema),
    defaultValues: { code: "", name: "", description: "", departmentId: "" },
  });

  React.useEffect(() => {
    if (!open) return;
    reset({
      code: record?.code ?? "",
      name: record?.name ?? "",
      description: record?.description ?? "",
      departmentId: record && "departmentId" in record ? (record.departmentId ?? "") : "",
    });
    setServerError(null);
  }, [open, record, reset]);

  async function onSubmit(values: Values) {
    setServerError(null);
    try {
      if (kind === "department") {
        const input = { code: values.code, name: values.name, description: values.description };
        if (record) await api.departments.update(record.id, input);
        else await api.departments.create(input);
      } else {
        const input = { ...values, departmentId: values.departmentId || undefined };
        if (record) await api.positions.update(record.id, input);
        else await api.positions.create(input);
      }
      toast.success(
        record
          ? t("master.updated", { name: values.name })
          : t("master.created", { name: values.name }),
      );
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["code", "name", "description", "departmentId"],
          conflictField: "code",
          fallback: t("master.saveFailed"),
        }),
      );
    }
  }

  const noun = kind === "department" ? t("master.department") : t("master.position");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {record ? t("master.editTitle", { noun }) : t("master.newTitle", { noun })}
          </DialogTitle>
          <DialogDescription>{t("master.formDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <FormField
            id="md-code"
            label={t("master.code")}
            error={errors.code?.message}
            hint={t("master.codeHint")}
            required
          >
            <Input autoComplete="off" className="font-mono" {...register("code")} />
          </FormField>
          <FormField id="md-name" label={t("common.name")} error={errors.name?.message} required>
            <Input autoComplete="off" {...register("name")} />
          </FormField>
          {kind === "position" ? (
            <FormField
              id="md-department"
              label={t("employees.department")}
              error={errors.departmentId?.message}
            >
              <NativeSelect className="w-full" {...register("departmentId")}>
                <NativeSelectOption value="">{t("common.none")}</NativeSelectOption>
                {departments.map((d) => (
                  <NativeSelectOption key={d.id} value={d.id}>
                    {d.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
          ) : null}
          <FormField
            id="md-description"
            label={t("master.descriptionLabel")}
            error={errors.description?.message}
          >
            <Textarea rows={3} {...register("description")} />
          </FormField>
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
