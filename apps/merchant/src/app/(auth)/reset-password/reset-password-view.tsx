"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { CheckCircle2Icon, Loader2Icon } from "lucide-react";
import { useT } from "@hr/core/i18n";
import { normalizeCompanyCode } from "@hr/core/validation";
import { Button } from "@hr/ui/components/button";
import { FieldError } from "@hr/ui/components/field-error";
import { FormField } from "@hr/ui/components/form-field";
import { Input } from "@hr/ui/components/input";
import { AuthLayout } from "@hr/ui/components/shell/auth-layout";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { api } from "@/lib/api";
import { setPasswordSchema } from "@/lib/schemas";

type Values = z.infer<typeof setPasswordSchema>;

export function ResetPasswordView() {
  const t = useT();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const company = normalizeCompanyCode(params.get("company") ?? "");
  const [done, setDone] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(setPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const loginHref = company ? `/login?company=${encodeURIComponent(company)}` : "/login";

  async function onSubmit(values: Values) {
    setServerError(null);
    try {
      await api.auth.resetPassword({ token, password: values.password });
      setDone(true);
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, { fields: ["password"], fallback: t("reset.failed") }),
      );
    }
  }

  return (
    <AuthLayout
      brand={t("app.merchantName")}
      title={t("reset.title")}
      footer={
        <Link href={loginHref} className="text-primary underline-offset-4 hover:underline">
          {t("auth.backToSignIn")}
        </Link>
      }
    >
      {!token ? (
        <p role="alert" className="text-body text-danger">
          {t("reset.missingToken")}
        </p>
      ) : done ? (
        <div role="status" className="flex flex-col items-center gap-3 text-center">
          <CheckCircle2Icon aria-hidden className="text-success size-10" />
          <p className="text-body">{t("reset.done")}</p>
          <Button nativeButton={false} render={<Link href={loginHref} />}>
            {t("auth.signIn")}
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <FormField
            id="password"
            label={t("auth.newPassword")}
            error={errors.password?.message}
            hint={t("auth.passwordPolicy")}
            required
          >
            <Input type="password" autoComplete="new-password" {...register("password")} />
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
          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
            {t("reset.submit")}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
