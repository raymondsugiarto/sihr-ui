"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError } from "@hr/api/core";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent } from "@hr/ui/components/card";
import { FieldError } from "@hr/ui/components/field-error";
import { FormField } from "@hr/ui/components/form-field";
import { Input } from "@hr/ui/components/input";
import { PageHeader } from "@hr/ui/components/page-header";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { api } from "@/lib/api";
import { changePasswordSchema } from "@/lib/schemas";

type Values = z.infer<typeof changePasswordSchema>;

export function ChangePasswordView() {
  const t = useT();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  async function onSubmit(values: Values) {
    setServerError(null);
    try {
      await api.auth.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      toast.success(t("account.passwordChanged"));
      reset();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401 && /password/i.test(err.message)) {
        setError("currentPassword", { type: "server", message: err.message });
        return;
      }
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["currentPassword", "newPassword"],
          fallback: t("account.passwordFailed"),
        }),
      );
    }
  }

  return (
    <>
      <PageHeader title={t("nav.changePassword")} description={t("account.passwordDescription")} />
      <Card className="max-w-lg">
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
            <FormField
              id="currentPassword"
              label={t("account.currentPassword")}
              error={errors.currentPassword?.message}
              required
            >
              <Input
                type="password"
                autoComplete="current-password"
                {...register("currentPassword")}
              />
            </FormField>
            <FormField
              id="newPassword"
              label={t("auth.newPassword")}
              error={errors.newPassword?.message}
              hint={t("auth.passwordPolicy")}
              required
            >
              <Input type="password" autoComplete="new-password" {...register("newPassword")} />
            </FormField>
            <FormField
              id="confirmPassword"
              label={t("auth.confirmPassword")}
              error={errors.confirmPassword?.message}
              required
            >
              <Input type="password" autoComplete="new-password" {...register("confirmPassword")} />
            </FormField>
            <FieldError role="alert">{serverError}</FieldError>
            <div>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
                {t("account.changePassword")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
