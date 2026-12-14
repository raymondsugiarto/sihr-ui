"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Loader2Icon, MailCheckIcon } from "lucide-react";
import { ApiError } from "@hr/api/core";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { FieldError } from "@hr/ui/components/field-error";
import { FormField } from "@hr/ui/components/form-field";
import { Input } from "@hr/ui/components/input";
import { AuthLayout } from "@hr/ui/components/shell/auth-layout";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { api } from "@/lib/api";
import { forgotPasswordSchema } from "@/lib/schemas";
import { readRememberedCompanyCode } from "@/lib/session";

type Values = z.input<typeof forgotPasswordSchema>;
type Parsed = z.output<typeof forgotPasswordSchema>;

export function ForgotPasswordView() {
  const t = useT();
  const [sent, setSent] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Values, unknown, Parsed>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { companyCode: "", email: "" },
  });

  React.useEffect(() => {
    setValue("companyCode", readRememberedCompanyCode());
  }, [setValue]);

  async function onSubmit(values: Parsed) {
    setServerError(null);
    try {
      await api.auth.forgotPassword(values);
      setSent(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) setServerError(t("auth.tooManyAttempts"));
      else
        setServerError(
          applyApiErrors(err, setError, {
            fields: ["companyCode", "email"],
            fallback: t("forgot.failed"),
          }),
        );
    }
  }

  return (
    <AuthLayout
      brand={t("app.merchantName")}
      title={t("forgot.title")}
      description={sent ? undefined : t("forgot.description")}
      footer={
        <Link href="/login" className="text-primary underline-offset-4 hover:underline">
          {t("auth.backToSignIn")}
        </Link>
      }
    >
      {sent ? (
        <div role="status" className="flex flex-col items-center gap-3 text-center">
          <MailCheckIcon aria-hidden className="text-success size-10" />
          <p className="text-body">{t("forgot.sent")}</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <FormField
            id="companyCode"
            label={t("auth.companyCode")}
            error={errors.companyCode?.message}
            required
          >
            <Input autoCapitalize="characters" className="uppercase" {...register("companyCode")} />
          </FormField>
          <FormField id="email" label={t("auth.email")} error={errors.email?.message} required>
            <Input type="email" autoComplete="email" {...register("email")} />
          </FormField>
          <FieldError role="alert">{serverError}</FieldError>
          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
            {t("forgot.submit")}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
