"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError } from "@hr/api/core";
import { useI18n } from "@hr/core/i18n";
import { isValidCompanyCode, normalizeCompanyCode } from "@hr/core/validation";
import { Button } from "@hr/ui/components/button";
import { FieldError } from "@hr/ui/components/field-error";
import { FormField } from "@hr/ui/components/form-field";
import { Input } from "@hr/ui/components/input";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { AuthLayout } from "@hr/ui/components/shell/auth-layout";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import { signupSchema, type SignupValues } from "@/lib/schemas";
import { rememberCompanyCode } from "@/lib/session";
import { browserTimezone, timezoneOptions } from "@/lib/timezones";

type Parsed = ReturnType<typeof signupSchema.parse>;

const FIELDS = [
  "companyName",
  "companyCode",
  "adminFullName",
  "adminEmail",
  "password",
  "timezone",
  "locale",
  "phone",
  "industry",
] as const;

export function SignupView() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const { login } = useAuth();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const zones = React.useMemo(() => timezoneOptions(), []);

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SignupValues, unknown, Parsed>({
    resolver: zodResolver(signupSchema),
    mode: "onTouched",
    defaultValues: {
      companyName: "",
      companyCode: "",
      adminFullName: "",
      adminEmail: "",
      password: "",
      confirmPassword: "",
      timezone: "Asia/Jakarta",
      locale,
      phone: "",
      industry: "",
    },
  });

  React.useEffect(() => {
    setValue("timezone", browserTimezone());
  }, [setValue]);

  const code = watch("companyCode");
  const codePreview = code && isValidCompanyCode(code) ? normalizeCompanyCode(code) : null;

  async function onSubmit(values: Parsed) {
    setServerError(null);
    const { confirmPassword: _confirm, ...input } = values;
    try {
      const out = await api.tenant.signup(input);
      rememberCompanyCode(out.tenant.code);
      toast.success(t("signup.created", { code: out.tenant.code }));
      try {
        await login({
          companyCode: out.tenant.code,
          email: input.adminEmail,
          password: input.password,
        });
        router.replace("/");
      } catch {
        router.replace("/login");
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        setServerError(t("auth.tooManyAttempts"));
        return;
      }
      // 409 "company code is not available" (taken or reserved) / duplicate email.
      const conflictField =
        err instanceof ApiError && /email/i.test(err.message) ? "adminEmail" : "companyCode";
      setServerError(
        applyApiErrors(err, setError, {
          fields: FIELDS,
          conflictField,
          fallback: t("signup.failed"),
        }),
      );
    }
  }

  return (
    <AuthLayout
      brand={t("app.merchantName")}
      title={t("signup.title")}
      description={t("signup.description")}
      footer={
        <p className="text-text-muted">
          {t("signup.haveAccount")}{" "}
          <Link href="/login" className="text-primary underline-offset-4 hover:underline">
            {t("auth.signIn")}
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <FormField
          id="companyName"
          label={t("signup.companyName")}
          error={errors.companyName?.message}
          required
        >
          <Input autoComplete="organization" {...register("companyName")} />
        </FormField>
        <FormField
          id="companyCode"
          label={t("auth.companyCode")}
          error={errors.companyCode?.message}
          hint={codePreview ? t("signup.codePreview", { code: codePreview }) : t("signup.codeHint")}
          required
        >
          <Input
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={12}
            className="uppercase"
            {...register("companyCode")}
          />
        </FormField>
        <FormField
          id="adminFullName"
          label={t("signup.adminName")}
          error={errors.adminFullName?.message}
          required
        >
          <Input autoComplete="name" {...register("adminFullName")} />
        </FormField>
        <FormField
          id="adminEmail"
          label={t("auth.email")}
          error={errors.adminEmail?.message}
          required
        >
          <Input type="email" autoComplete="email" {...register("adminEmail")} />
        </FormField>
        <FormField
          id="password"
          label={t("auth.password")}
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
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="timezone" label={t("settings.timezone")} error={errors.timezone?.message}>
            <NativeSelect className="w-full" {...register("timezone")}>
              {zones.map((z) => (
                <NativeSelectOption key={z} value={z}>
                  {z}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
          <FormField id="locale" label={t("settings.locale")} error={errors.locale?.message}>
            <NativeSelect className="w-full" {...register("locale")}>
              <NativeSelectOption value="en">English</NativeSelectOption>
              <NativeSelectOption value="id">Bahasa Indonesia</NativeSelectOption>
            </NativeSelect>
          </FormField>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="phone" label={t("company.phone")} error={errors.phone?.message}>
            <Input type="tel" autoComplete="tel" {...register("phone")} />
          </FormField>
          <FormField id="industry" label={t("company.industry")} error={errors.industry?.message}>
            <Input {...register("industry")} />
          </FormField>
        </div>
        <FieldError role="alert">{serverError}</FieldError>
        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
          {t("signup.submit")}
        </Button>
      </form>
    </AuthLayout>
  );
}
