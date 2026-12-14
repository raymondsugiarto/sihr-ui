"use client";

import * as React from "react";
import { toast } from "sonner";
import { errorMessage, saveDownload, type DownloadResult, type ExportFormat } from "@hr/api/core";
import { useI18n } from "@hr/core/i18n";
import { Input } from "@hr/ui/components/input";
import { Label } from "@hr/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { SearchSelect, type SelectOption } from "@hr/ui/components/search-select";
import { TableHead } from "@hr/ui/components/table";
import { useEmployeeOptions } from "@/hooks/use-employee-options";
import { useMasterData } from "@/hooks/use-master-data";
import { useLeaveTypes } from "@/hooks/use-leave-types";
import type { DateRange, RangeError } from "@/lib/reports";

/** A labelled filter control. */
export function Field({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

/** Column header cell with the right scope for screen readers. */
export function ColHead({ children, numeric }: { children: React.ReactNode; numeric?: boolean }) {
  return (
    <TableHead scope="col" className={numeric ? "text-right" : undefined}>
      {children}
    </TableHead>
  );
}

export function DateRangeFields({
  prefix,
  range,
  onChange,
}: {
  prefix: string;
  range: DateRange;
  onChange: (range: DateRange) => void;
}) {
  const { t } = useI18n();
  return (
    <>
      <Field id={`${prefix}-from`} label={t("common.from")}>
        <Input
          id={`${prefix}-from`}
          type="date"
          value={range.from}
          onChange={(e) => onChange({ ...range, from: e.target.value })}
        />
      </Field>
      <Field id={`${prefix}-to`} label={t("common.to")}>
        <Input
          id={`${prefix}-to`}
          type="date"
          value={range.to}
          onChange={(e) => onChange({ ...range, to: e.target.value })}
        />
      </Field>
    </>
  );
}

export function DepartmentField({
  prefix,
  value,
  onChange,
}: {
  prefix: string;
  value: string;
  onChange: (id: string) => void;
}) {
  const { t } = useI18n();
  const { departments } = useMasterData();
  return (
    <Field id={`${prefix}-dept`} label={t("employees.department")}>
      <NativeSelect id={`${prefix}-dept`} value={value} onChange={(e) => onChange(e.target.value)}>
        <NativeSelectOption value="">{t("employees.allDepartments")}</NativeSelectOption>
        {departments.map((d) => (
          <NativeSelectOption key={d.id} value={d.id}>
            {d.name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
}

export function EmployeeField({
  prefix,
  value,
  onChange,
}: {
  prefix: string;
  value: SelectOption | null;
  onChange: (option: SelectOption | null) => void;
}) {
  const { t } = useI18n();
  const employees = useEmployeeOptions();
  return (
    <Field id={`${prefix}-employee`} label={t("leave.employee")}>
      <SearchSelect
        id={`${prefix}-employee`}
        options={employees.options}
        value={value}
        onChange={onChange}
        onSearch={employees.setQuery}
        placeholder={t("reports.allEmployees")}
        emptyText={t("common.noResults")}
      />
    </Field>
  );
}

export function LeaveTypeField({
  prefix,
  value,
  onChange,
}: {
  prefix: string;
  value: string;
  onChange: (id: string) => void;
}) {
  const { t } = useI18n();
  const { types } = useLeaveTypes();
  return (
    <Field id={`${prefix}-type`} label={t("leave.type")}>
      <NativeSelect id={`${prefix}-type`} value={value} onChange={(e) => onChange(e.target.value)}>
        <NativeSelectOption value="">{t("leave.allTypes")}</NativeSelectOption>
        {types.map((lt) => (
          <NativeSelectOption key={lt.id} value={lt.id}>
            {lt.name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
}

/** Friendly message of a failed range validation. */
export function RangeErrorText({ error }: { error: RangeError | null }) {
  const { t } = useI18n();
  if (!error) return null;
  const text =
    error.key === "reports.range.tooLong" ? t(error.key, { max: error.max }) : t(error.key);
  return (
    <p role="alert" className="text-small text-danger">
      {text}
    </p>
  );
}

/** Returns the export handler of a report: downloads the file or toasts the failure. */
export function useReportExport(fileBase: string) {
  const { t } = useI18n();
  return React.useCallback(
    async (format: ExportFormat, run: () => Promise<DownloadResult>) => {
      try {
        saveDownload(await run(), `${fileBase}.${format}`);
      } catch (err) {
        toast.error(errorMessage(err, t("reports.exportFailed")));
      }
    },
    [fileBase, t],
  );
}
