"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import type { PlanOutput } from "@hr/api/platform";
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
import { loadAllPages } from "@hr/ui/hooks/use-api";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { api } from "@/lib/api";
import { createTenantSchema, type CreateTenantValues } from "@/lib/schemas";
import { timezoneOptions } from "@/lib/timezones";

type Parsed = ReturnType<typeof createTenantSchema.parse>;

const EMPTY: CreateTenantValues = {
  companyName: "",
  companyCode: "",
  adminFullName: "",
  adminEmail: "",
  password: "",
  timezone: "Asia/Jakarta",
  locale: "id",
  phone: "",
  industry: "",
  planId: "",
};

interface CreateTenantDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function CreateTenantDialog({ open, onOpenChange, onSaved }: CreateTenantDialogProps) {
  const t = useT();
  const router = useRouter();
  const zones = React.useMemo(() => timezoneOptions(), []);
  const [plans, setPlans] = React.useState<PlanOutput[]>([]);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateTenantValues, unknown, Parsed>({
    resolver: zodResolver(createTenantSchema),
    defaultValues: EMPTY,
  });

  React.useEffect(() => {
    if (!open) return;
    reset(EMPTY);
    setServerError(null);
    loadAllPages((page) => api.plans.list({ page, pageSize: 100 }))
      .then((list) => setPlans(list.filter((p) => p.isActive)))
      .catch(() => setPlans([]));
  }, [open, reset]);

  async function onSubmit(v: Parsed) {
    setServerError(null);
    try {
      const out = await api.tenants.create({
        ...v,
        phone: v.phone || undefined,
        industry: v.industry || undefined,
        planId: v.planId || undefined,
      });
      toast.success(t("admin.tenants.createdToast", { code: out.tenant.code }));
      onOpenChange(false);
      onSaved();
      router.push(`/tenants/${out.tenant.id}`);
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: [
            "companyName",
            "companyCode",
            "adminFullName",
            "adminEmail",
            "password",
            "timezone",
            "locale",
            "phone",
            "industry",
            "planId",
          ],
          conflictField: "companyCode",
          fallback: t("admin.tenants.createFailed"),
        }),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("admin.tenants.new")}</DialogTitle>
          <DialogDescription>{t("admin.tenants.createDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="t-name"
            label={t("company.name")}
            error={errors.companyName?.message}
            required
          >
            <Input autoComplete="off" {...register("companyName")} />
          </FormField>
          <FormField
            id="t-code"
            label={t("auth.companyCode")}
            error={errors.companyCode?.message}
            hint={t("signup.codeHint")}
            required
          >
            <Input
              className="font-mono uppercase"
              maxLength={12}
              autoComplete="off"
              {...register("companyCode")}
            />
          </FormField>
          <FormField
            id="t-admin"
            label={t("admin.tenants.adminName")}
            error={errors.adminFullName?.message}
            required
          >
            <Input autoComplete="off" {...register("adminFullName")} />
          </FormField>
          <FormField
            id="t-email"
            label={t("admin.tenants.adminEmail")}
            error={errors.adminEmail?.message}
            required
          >
            <Input type="email" autoComplete="off" {...register("adminEmail")} />
          </FormField>
          <FormField
            id="t-password"
            label={t("admin.tenants.initialPassword")}
            error={errors.password?.message}
            hint={t("admin.tenants.initialPasswordHint")}
            required
          >
            <Input type="password" autoComplete="new-password" {...register("password")} />
          </FormField>
          <FormField id="t-plan" label={t("admin.tenants.plan")} error={errors.planId?.message}>
            <NativeSelect className="w-full" {...register("planId")}>
              <NativeSelectOption value="">{t("company.noPlan")}</NativeSelectOption>
              {plans.map((p) => (
                <NativeSelectOption key={p.id} value={p.id}>
                  {p.name} ({p.maxEmployees})
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
          <FormField id="t-tz" label={t("settings.timezone")} error={errors.timezone?.message}>
            <NativeSelect className="w-full" {...register("timezone")}>
              {zones.map((z) => (
                <NativeSelectOption key={z} value={z}>
                  {z}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
          <FormField id="t-locale" label={t("settings.locale")} error={errors.locale?.message}>
            <NativeSelect className="w-full" {...register("locale")}>
              <NativeSelectOption value="id">Bahasa Indonesia</NativeSelectOption>
              <NativeSelectOption value="en">English</NativeSelectOption>
            </NativeSelect>
          </FormField>
          <FormField id="t-phone" label={t("company.phone")} error={errors.phone?.message}>
            <Input type="tel" autoComplete="off" {...register("phone")} />
          </FormField>
          <FormField id="t-industry" label={t("company.industry")} error={errors.industry?.message}>
            <Input autoComplete="off" {...register("industry")} />
          </FormField>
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
              {t("admin.tenants.new")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
