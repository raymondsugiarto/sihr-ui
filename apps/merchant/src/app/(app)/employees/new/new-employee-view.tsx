"use client";

import { useT } from "@hr/core/i18n";
import { PageHeader } from "@hr/ui/components/page-header";
import { EmployeeForm } from "../employee-form";

export function NewEmployeeView() {
  const t = useT();
  return (
    <>
      <PageHeader title={t("employees.new")} description={t("employees.newDescription")} />
      <EmployeeForm employee={null} />
    </>
  );
}
