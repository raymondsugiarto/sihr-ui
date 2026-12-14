"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BanIcon, Loader2Icon } from "lucide-react";
import { ApiError } from "@hr/api/core";
import { useT } from "@hr/core/i18n";
import { companyCodeSchema } from "@hr/core/validation";
import { Button } from "@hr/ui/components/button";
import { FieldError } from "@hr/ui/components/field-error";
import { FormField } from "@hr/ui/components/form-field";
import { Input } from "@hr/ui/components/input";
import { AuthLayout } from "@hr/ui/components/shell/auth-layout";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { PortalNotAllowedError, useAuth } from "@/components/auth-provider";
import { safeNextPath } from "@/lib/routes";
import { forgetCompanyCode, initialCompanyCode, readRememberedCompanyCode } from "@/lib/session";

const schema = z.object({
  companyCode: companyCodeSchema,
  email: z.string().trim().min(1, "Email is required").max(255),
  password: z.string().min(1, "Password is required").max(200),
});
type Values = z.input<typeof schema>;
type Parsed = z.output<typeof schema>;

export function LoginView() {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const { login, state } = useAuth();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [blocked, setBlocked] = React.useState<string | null>(null);
  const [remembered, setRemembered] = React.useState("");

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<Values, unknown, Parsed>({
    resolver: zodResolver(schema),
    defaultValues: { companyCode: "", email: "", password: "" },
  });

  // Prefill the company code: invite/reset link `?company=` first, then the remembered one.
  React.useEffect(() => {
    const r = readRememberedCompanyCode();
    setRemembered(r);
    const code = initialCompanyCode(params.get("company"), r);
    if (code) {
      setValue("companyCode", code);
      setFocus("email");
    } else setFocus("companyCode");
  }, [params, setValue, setFocus]);

  const notice = state.status === "anonymous" ? state.notice : undefined;

  async function onSubmit(values: Parsed) {
    setServerError(null);
    setBlocked(null);
    try {
      await login(values);
      router.replace(safeNextPath(params.get("next")));
    } catch (err) {
      if (err instanceof PortalNotAllowedError) {
        setServerError(t("auth.employeeNotAllowed"));
      } else if (err instanceof ApiError && err.status === 403) {
        // Suspended / trial ended / terminated company, or device binding.
        setBlocked(err.message);
      } else if (err instanceof ApiError && err.status === 429) {
        setServerError(t("auth.tooManyAttempts"));
      } else {
        setServerError(
          applyApiErrors(err, setError, {
            fields: ["companyCode", "email", "password"],
            fallback: t("auth.loginFailed"),
          }),
        );
      }
    }
  }

  function switchCompany() {
    forgetCompanyCode();
    setRemembered("");
    setValue("companyCode", "");
    setFocus("companyCode");
  }

  return (
    <AuthLayout
      brand={t("app.merchantName")}
      title={t("auth.loginTitle")}
      description={t("auth.loginDescription")}
      footer={
        <>
          <Link href="/forgot-password" className="text-primary underline-offset-4 hover:underline">
            {t("auth.forgotPassword")}
          </Link>
          <p className="text-text-muted">
            {t("auth.noAccount")}{" "}
            <Link href="/signup" className="text-primary underline-offset-4 hover:underline">
              {t("auth.signupLink")}
            </Link>
          </p>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        {notice ? (
          <p role="status" className="bg-muted text-small rounded-md px-3 py-2">
            {notice}
          </p>
        ) : null}
        {blocked ? (
          <div
            role="alert"
            className="border-destructive/40 bg-destructive/10 text-small text-danger flex gap-2 rounded-md border px-3 py-2"
          >
            <BanIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>{blocked}</span>
          </div>
        ) : null}
        <FormField
          id="companyCode"
          label={t("auth.companyCode")}
          error={errors.companyCode?.message}
          hint={
            remembered ? (
              <button
                type="button"
                className="text-primary underline-offset-4 hover:underline"
                onClick={switchCompany}
              >
                {t("auth.useOtherCompany")}
              </button>
            ) : (
              t("auth.companyCodeHint")
            )
          }
          required
        >
          <Input
            autoComplete="organization"
            autoCapitalize="characters"
            spellCheck={false}
            className="uppercase"
            {...register("companyCode")}
          />
        </FormField>
        <FormField id="email" label={t("auth.email")} error={errors.email?.message} required>
          <Input type="email" autoComplete="username" {...register("email")} />
        </FormField>
        <FormField
          id="password"
          label={t("auth.password")}
          error={errors.password?.message}
          required
        >
          <Input type="password" autoComplete="current-password" {...register("password")} />
        </FormField>
        <FieldError role="alert">{serverError}</FieldError>
        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
          {t("auth.signIn")}
        </Button>
      </form>
    </AuthLayout>
  );
}
