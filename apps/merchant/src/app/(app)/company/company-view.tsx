"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import type { TenantOutput } from "@hr/api/merchant";
import { formatNumber } from "@hr/core/format";
import { useI18n, useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { FieldError } from "@hr/ui/components/field-error";
import { FormField } from "@hr/ui/components/form-field";
import { Input } from "@hr/ui/components/input";
import { PageHeader } from "@hr/ui/components/page-header";
import { ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { Textarea } from "@hr/ui/components/textarea";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { useAuth } from "@/components/auth-provider";
import { TenantStatusBadge } from "@/components/status-badges";
import { useFormat, useTenant } from "@/components/tenant-provider";
import { api } from "@/lib/api";
import { companySchema } from "@/lib/schemas";

type Values = z.infer<typeof companySchema>;

/** Employees counted against the plan cap: every non-terminated employee (backend rule). */
async function countCapped(signal: AbortSignal): Promise<number> {
  const [all, terminated] = await Promise.all([
    api.employees.list({ page: 1, pageSize: 1 }, signal),
    api.employees.list({ page: 1, pageSize: 1, status: "terminated" }, signal),
  ]);
  return all.pagination.totalItems - terminated.pagination.totalItems;
}

function PlanCard({ company }: { company: TenantOutput }) {
  const t = useT();
  const { locale } = useI18n();
  const fmt = useFormat();
  const load = React.useCallback((signal: AbortSignal) => countCapped(signal), []);
  const { state } = useApiResource(load);
  const used = state.kind === "ok" ? state.data : null;
  const pct =
    used !== null && company.maxEmployees > 0
      ? Math.min(100, (used / company.maxEmployees) * 100)
      : 0;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("company.planTitle")}</CardTitle>
        <CardDescription>{t("company.planDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <dl className="text-body grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-small text-text-muted">{t("common.status")}</dt>
            <dd className="pt-1">
              <TenantStatusBadge status={company.status} />
            </dd>
          </div>
          <div>
            <dt className="text-small text-text-muted">{t("company.plan")}</dt>
            <dd className="pt-1 font-medium">
              {company.planId ? t("company.planAssigned") : t("company.noPlan")}
            </dd>
          </div>
          {company.trialEndsAt ? (
            <div>
              <dt className="text-small text-text-muted">{t("company.trialEnds")}</dt>
              <dd className="pt-1 tabular-nums">{fmt.dateTime(company.trialEndsAt)}</dd>
            </div>
          ) : null}
          <div>
            <dt className="text-small text-text-muted">{t("company.employeeCap")}</dt>
            <dd className="pt-1 tabular-nums">
              {used === null ? "…" : formatNumber(used, locale)} /{" "}
              {formatNumber(company.maxEmployees, locale)}
            </dd>
          </div>
        </dl>
        <div
          className="bg-muted h-2 w-full overflow-hidden rounded-full"
          role="progressbar"
          aria-label={t("company.employeeCap")}
          aria-valuemin={0}
          aria-valuemax={company.maxEmployees}
          aria-valuenow={used ?? 0}
        >
          {/* Width steps in 10% classes (no inline styles). */}
          <div
            className={
              pct >= 100
                ? "bg-danger h-full w-full"
                : pct >= 90
                  ? "bg-warning h-full w-11/12"
                  : pct >= 75
                    ? "bg-primary h-full w-3/4"
                    : pct >= 50
                      ? "bg-primary h-full w-1/2"
                      : pct >= 25
                        ? "bg-primary h-full w-1/4"
                        : pct > 0
                          ? "bg-primary h-full w-1/12"
                          : "h-full w-0"
            }
          />
        </div>
        <p className="text-caption text-text-muted">{t("company.planContact")}</p>
      </CardContent>
    </Card>
  );
}

function ProfileForm({ company, canEdit }: { company: TenantOutput; canEdit: boolean }) {
  const t = useT();
  const { setCompany } = useTenant();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<Values>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      name: company.name,
      legalName: company.legalName,
      email: company.email,
      phone: company.phone,
      address: company.address,
      industry: company.industry,
      logoUrl: company.logoUrl,
    },
  });

  async function onSubmit(values: Values) {
    setServerError(null);
    try {
      const out = await api.tenant.updateCompany(values);
      setCompany(out);
      reset(values);
      toast.success(t("company.saved"));
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["name", "legalName", "email", "phone", "address", "industry", "logoUrl"],
          fallback: t("company.saveFailed"),
        }),
      );
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("company.profileTitle")}</CardTitle>
        <CardDescription>
          {t("company.codeLabel")}: <span className="font-mono font-medium">{company.code}</span>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <fieldset disabled={!canEdit} className="contents">
            <FormField id="name" label={t("company.name")} error={errors.name?.message} required>
              <Input {...register("name")} />
            </FormField>
            <FormField
              id="legalName"
              label={t("company.legalName")}
              error={errors.legalName?.message}
            >
              <Input {...register("legalName")} />
            </FormField>
            <FormField id="email" label={t("company.email")} error={errors.email?.message}>
              <Input type="email" {...register("email")} />
            </FormField>
            <FormField id="phone" label={t("company.phone")} error={errors.phone?.message}>
              <Input type="tel" {...register("phone")} />
            </FormField>
            <FormField id="industry" label={t("company.industry")} error={errors.industry?.message}>
              <Input {...register("industry")} />
            </FormField>
            <FormField id="logoUrl" label={t("company.logoUrl")} error={errors.logoUrl?.message}>
              <Input type="url" placeholder="https://" {...register("logoUrl")} />
            </FormField>
            <FormField
              id="address"
              label={t("company.address")}
              error={errors.address?.message}
              className="sm:col-span-2"
            >
              <Textarea rows={3} {...register("address")} />
            </FormField>
          </fieldset>
          <FieldError role="alert" className="sm:col-span-2">
            {serverError}
          </FieldError>
          {canEdit ? (
            <div className="sm:col-span-2">
              <Button type="submit" disabled={isSubmitting || !isDirty}>
                {isSubmitting ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
                {t("common.saveChanges")}
              </Button>
            </div>
          ) : (
            <p className="text-caption text-text-muted sm:col-span-2">
              {t("common.readOnlyAdmin")}
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}

export function CompanyView() {
  const t = useT();
  const { can } = useAuth();
  const load = React.useCallback((signal: AbortSignal) => api.tenant.getCompany(signal), []);
  const { state, reload } = useApiResource(load, t("company.loadFailed"));

  return (
    <>
      <PageHeader title={t("nav.company")} description={t("company.description")} />
      {state.kind === "loading" ? (
        <LoadingState rows={6} />
      ) : state.kind === "forbidden" ? (
        <ForbiddenState message={state.message} />
      ) : state.kind !== "ok" ? (
        <ErrorState message={state.message} onRetry={reload} />
      ) : (
        <div className="grid gap-6 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <ProfileForm company={state.data} canEdit={can("company.write")} />
          </div>
          <PlanCard company={state.data} />
        </div>
      )}
    </>
  );
}
