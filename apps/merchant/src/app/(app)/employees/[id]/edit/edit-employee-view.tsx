"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { useT } from "@hr/core/i18n";
import { PageHeader } from "@hr/ui/components/page-header";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { api } from "@/lib/api";
import { EmployeeForm } from "../../employee-form";

export function EditEmployeeView() {
  const t = useT();
  const { id } = useParams<{ id: string }>();
  const load = React.useCallback((signal: AbortSignal) => api.employees.get(id, signal), [id]);
  const { state, reload } = useApiResource(load, t("employees.loadFailed"));

  if (state.kind === "loading") return <LoadingState rows={8} />;
  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;
  if (state.kind === "notFound") return <EmptyState title={t("employees.notFound")} />;
  if (state.kind === "error") return <ErrorState message={state.message} onRetry={reload} />;
  return (
    <>
      <PageHeader title={t("employees.editTitle", { name: state.data.fullName })} />
      <EmployeeForm employee={state.data} />
    </>
  );
}
