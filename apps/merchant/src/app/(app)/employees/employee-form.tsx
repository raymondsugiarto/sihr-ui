"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import {
  EMPLOYEE_STATUSES,
  EMPLOYMENT_TYPES,
  GENDERS,
  type EmployeeDetailOutput,
} from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { Checkbox } from "@hr/ui/components/checkbox";
import { FieldError } from "@hr/ui/components/field-error";
import { FormField } from "@hr/ui/components/form-field";
import { Input } from "@hr/ui/components/input";
import { Label } from "@hr/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { SearchSelect, type SelectOption } from "@hr/ui/components/search-select";
import { Textarea } from "@hr/ui/components/textarea";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { useFormat } from "@/components/tenant-provider";
import { useEmployeeOptions } from "@/hooks/use-employee-options";
import { useMasterData } from "@/hooks/use-master-data";
import { api } from "@/lib/api";
import {
  EMPLOYEE_FIELDS,
  emptyEmployeeValues,
  employeeToValues,
  valuesToEmployeeInput,
} from "@/lib/employee-form";
import { employeeSchema, type EmployeeValues } from "@/lib/schemas";

interface EmployeeFormProps {
  /** Employee to edit (detail view), or null to create. */
  employee: EmployeeDetailOutput | null;
}

export function EmployeeForm({ employee }: EmployeeFormProps) {
  const t = useT();
  const fmt = useFormat();
  const router = useRouter();
  const { departments, positions, workLocations } = useMasterData();
  const managers = useEmployeeOptions({ excludeId: employee?.id });
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [manager, setManager] = React.useState<SelectOption | null>(
    employee?.manager ? { value: employee.manager.id, label: employee.manager.name } : null,
  );

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<EmployeeValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: employee ? employeeToValues(employee) : emptyEmployeeValues(fmt.today()),
  });

  const status = watch("status");
  const departmentId = watch("departmentId");
  const assigned = watch("workLocationIds");
  const visiblePositions = departmentId
    ? positions.filter((p) => !p.departmentId || p.departmentId === departmentId)
    : positions;

  async function onSubmit(values: EmployeeValues) {
    setServerError(null);
    const input = valuesToEmployeeInput(values);
    try {
      const out = employee
        ? await api.employees.update(employee.id, input)
        : await api.employees.create(input);
      toast.success(
        employee ? t("employees.updated") : t("employees.created", { name: out.fullName }),
      );
      router.push(`/employees/${out.id}`);
    } catch (err) {
      const msg = applyApiErrors(err, setError, {
        fields: EMPLOYEE_FIELDS,
        conflictField:
          err instanceof Error && /email/i.test(err.message) ? "email" : "employeeNumber",
        fallback: t("employees.saveFailed"),
      });
      setServerError(msg);
      if (msg) toast.error(msg);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t("employees.personal")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <FormField
            id="employeeNumber"
            label={t("employees.employeeNumber")}
            error={errors.employeeNumber?.message}
            required
          >
            <Input className="font-mono" autoComplete="off" {...register("employeeNumber")} />
          </FormField>
          <FormField
            id="fullName"
            label={t("common.fullName")}
            error={errors.fullName?.message}
            required
          >
            <Input autoComplete="off" {...register("fullName")} />
          </FormField>
          <FormField
            id="email"
            label={t("auth.email")}
            error={errors.email?.message}
            hint={t("employees.emailHint")}
          >
            <Input type="email" autoComplete="off" {...register("email")} />
          </FormField>
          <FormField id="phone" label={t("company.phone")} error={errors.phone?.message}>
            <Input type="tel" autoComplete="off" {...register("phone")} />
          </FormField>
          <FormField id="gender" label={t("employees.gender")} error={errors.gender?.message}>
            <NativeSelect className="w-full" {...register("gender")}>
              <NativeSelectOption value="">{t("common.notSet")}</NativeSelectOption>
              {GENDERS.map((g) => (
                <NativeSelectOption key={g} value={g}>
                  {t(`gender.${g}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            id="birthDate"
            label={t("employees.birthDate")}
            error={errors.birthDate?.message}
          >
            <Input type="date" {...register("birthDate")} />
          </FormField>
          <FormField
            id="address"
            label={t("company.address")}
            error={errors.address?.message}
            className="sm:col-span-2 lg:col-span-3"
          >
            <Textarea rows={2} {...register("address")} />
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("employees.emergencyContact")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <FormField
            id="ec-name"
            label={t("common.name")}
            error={errors.emergencyContact?.name?.message}
          >
            <Input autoComplete="off" {...register("emergencyContact.name")} />
          </FormField>
          <FormField
            id="ec-phone"
            label={t("company.phone")}
            error={errors.emergencyContact?.phone?.message}
          >
            <Input type="tel" autoComplete="off" {...register("emergencyContact.phone")} />
          </FormField>
          <FormField
            id="ec-relation"
            label={t("employees.relation")}
            error={errors.emergencyContact?.relation?.message}
          >
            <Input autoComplete="off" {...register("emergencyContact.relation")} />
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("employees.employment")}</CardTitle>
          <CardDescription>{t("employees.employmentHint")}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <FormField
            id="departmentId"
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
          <FormField
            id="positionId"
            label={t("employees.position")}
            error={errors.positionId?.message}
          >
            <NativeSelect className="w-full" {...register("positionId")}>
              <NativeSelectOption value="">{t("common.none")}</NativeSelectOption>
              {visiblePositions.map((p) => (
                <NativeSelectOption key={p.id} value={p.id}>
                  {p.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            id="managerId"
            label={t("employees.manager")}
            error={errors.managerId?.message}
          >
            <SearchSelect
              options={managers.options}
              value={manager}
              onChange={(o) => {
                setManager(o);
                setValue("managerId", o?.value ?? "", { shouldDirty: true });
              }}
              onSearch={managers.setQuery}
              placeholder={t("employees.searchManager")}
              emptyText={t("common.noResults")}
            />
          </FormField>
          <FormField
            id="joinDate"
            label={t("employees.joinDate")}
            error={errors.joinDate?.message}
            required
          >
            <Input type="date" {...register("joinDate")} />
          </FormField>
          <FormField
            id="employmentType"
            label={t("employees.employmentType")}
            error={errors.employmentType?.message}
            required
          >
            <NativeSelect className="w-full" {...register("employmentType")}>
              {EMPLOYMENT_TYPES.map((et) => (
                <NativeSelectOption key={et} value={et}>
                  {t(`employmentType.${et}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
          <FormField id="status" label={t("common.status")} error={errors.status?.message}>
            <NativeSelect className="w-full" {...register("status")}>
              {EMPLOYEE_STATUSES.map((s) => (
                <NativeSelectOption key={s} value={s}>
                  {t(`employeeStatus.${s}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
          {status === "terminated" ? (
            <FormField
              id="terminationDate"
              label={t("employees.terminationDate")}
              error={errors.terminationDate?.message}
              hint={t("employees.terminationHint")}
            >
              <Input type="date" {...register("terminationDate")} />
            </FormField>
          ) : null}

          <fieldset className="sm:col-span-2 lg:col-span-3">
            <legend className="pb-2 text-sm font-medium">{t("employees.workLocations")}</legend>
            {workLocations.length === 0 ? (
              <p className="text-small text-text-muted">
                {t("employees.noLocations")}{" "}
                <Link
                  href="/work-locations"
                  className="text-primary underline-offset-4 hover:underline"
                >
                  {t("nav.workLocations")}
                </Link>
              </p>
            ) : (
              <Controller
                control={control}
                name="workLocationIds"
                render={({ field }) => (
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {workLocations.map((w) => {
                      const checked = field.value.includes(w.id);
                      return (
                        <div
                          key={w.id}
                          className="flex min-h-10 items-center justify-between gap-2 rounded-md border px-3"
                        >
                          <Label className="flex items-center gap-2">
                            <Checkbox
                              checked={checked}
                              onCheckedChange={(c) => {
                                const next = c
                                  ? [...field.value, w.id]
                                  : field.value.filter((x) => x !== w.id);
                                field.onChange(next);
                                if (!c && watch("primaryWorkLocationId") === w.id)
                                  setValue("primaryWorkLocationId", next[0] ?? "");
                                if (c && next.length === 1) setValue("primaryWorkLocationId", w.id);
                              }}
                            />
                            {w.name}
                            {!w.isActive ? (
                              <span className="text-caption text-text-muted">
                                ({t("common.inactive")})
                              </span>
                            ) : null}
                          </Label>
                          {checked ? (
                            <label className="text-caption text-text-muted flex items-center gap-1">
                              <input
                                type="radio"
                                className="accent-primary size-4"
                                value={w.id}
                                {...register("primaryWorkLocationId")}
                              />
                              {t("employees.primary")}
                            </label>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}
              />
            )}
            <FieldError className="pt-2">
              {errors.workLocationIds?.message ?? errors.primaryWorkLocationId?.message}
            </FieldError>
            {assigned.length === 0 && workLocations.length > 0 ? (
              <p className="text-caption text-text-muted pt-2">
                {t("employees.noLocationWarning")}
              </p>
            ) : null}
          </fieldset>
        </CardContent>
      </Card>

      <FieldError role="alert">{serverError}</FieldError>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
          {employee ? t("common.saveChanges") : t("employees.create")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => router.push(employee ? `/employees/${employee.id}` : "/employees")}
          disabled={isSubmitting}
        >
          {t("common.cancel")}
        </Button>
      </div>
    </form>
  );
}
