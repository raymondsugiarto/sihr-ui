"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2Icon, ShieldIcon } from "lucide-react";
import { ApiError } from "@hr/api/core";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { FieldError } from "@hr/ui/components/field-error";
import { FormField } from "@hr/ui/components/form-field";
import { Input } from "@hr/ui/components/input";
import { AuthLayout } from "@hr/ui/components/shell/auth-layout";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { useAuth } from "@/components/auth-provider";
import { safeNextPath } from "@/lib/routes";

const schema = z.object({
  email: z.string().trim().min(1, "Email is required").max(255),
  password: z.string().min(1, "Password is required").max(200),
});
type Values = z.infer<typeof schema>;

/** Platform login: email + password, no company code (PRD 3.9). */
export function LoginView() {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const { login, state } = useAuth();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: Values) {
    setServerError(null);
    try {
      await login(values);
      router.replace(safeNextPath(params.get("next")));
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) setServerError(t("auth.tooManyAttempts"));
      else if (err instanceof ApiError)
        setServerError(
          applyApiErrors(err, setError, {
            fields: ["email", "password"],
            fallback: t("auth.loginFailed"),
          }),
        );
      else setServerError(err instanceof Error ? err.message : t("auth.loginFailed"));
    }
  }

  const notice = state.status === "anonymous" ? state.notice : undefined;

  return (
    <AuthLayout
      brand={
        <span className="inline-flex items-center gap-2">
          <ShieldIcon aria-hidden className="size-5" /> {t("app.adminName")}
        </span>
      }
      title={t("admin.loginTitle")}
      description={t("admin.loginDescription")}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        {notice ? (
          <p role="status" className="bg-muted text-small rounded-md px-3 py-2">
            {notice}
          </p>
        ) : null}
        <FormField id="email" label={t("auth.email")} error={errors.email?.message} required>
          <Input type="email" autoComplete="username" autoFocus {...register("email")} />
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
