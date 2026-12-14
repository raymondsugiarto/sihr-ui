"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
import { PortalNotAllowedError, useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import { setPasswordSchema } from "@/lib/schemas";
import { rememberCompanyCode } from "@/lib/session";

type Values = z.infer<typeof setPasswordSchema>;

export function InviteView() {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const company = normalizeCompanyCode(params.get("company") ?? "");
  const { acceptSession } = useAuth();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [mobileOnly, setMobileOnly] = React.useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(setPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  async function onSubmit(values: Values) {
    setServerError(null);
    try {
      const out = await api.auth.acceptInvite({ token, password: values.password });
      try {
        await acceptSession(out);
        router.replace("/");
      } catch (err) {
        if (err instanceof PortalNotAllowedError) {
          rememberCompanyCode(out.tenant.code);
          setMobileOnly(true);
        } else throw err;
      }
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, { fields: ["password"], fallback: t("invite.failed") }),
      );
    }
  }

  if (!token) {
    return (
      <AuthLayout brand={t("app.merchantName")} title={t("invite.title")}>
        <p role="alert" className="text-body text-danger">
          {t("invite.missingToken")}
        </p>
      </AuthLayout>
    );
  }

  if (mobileOnly) {
    return (
      <AuthLayout brand={t("app.merchantName")} title={t("invite.activatedTitle")}>
        <div role="status" className="flex flex-col items-center gap-3 text-center">
          <CheckCircle2Icon aria-hidden className="text-success size-10" />
          <p className="text-body">{t("invite.mobileOnly", { code: company })}</p>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      brand={t("app.merchantName")}
      title={t("invite.title")}
      description={company ? t("invite.description", { code: company }) : undefined}
      footer={
        <Link
          href={company ? `/login?company=${encodeURIComponent(company)}` : "/login"}
          className="text-primary underline-offset-4 hover:underline"
        >
          {t("auth.backToSignIn")}
        </Link>
      }
    >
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
          {t("invite.submit")}
        </Button>
      </form>
    </AuthLayout>
  );
}
