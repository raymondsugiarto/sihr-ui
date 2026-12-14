"use client";

import * as React from "react";
import {
  OVERTIME_SOURCES,
  OVERTIME_STATUSES,
  type OvertimeSource,
  type OvertimeStatus,
} from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Card, CardContent } from "@hr/ui/components/card";
import { Input } from "@hr/ui/components/input";
import { Label } from "@hr/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { PageHeader } from "@hr/ui/components/page-header";
import { PaginationBar } from "@hr/ui/components/pagination-bar";
import { SearchSelect, type SelectOption } from "@hr/ui/components/search-select";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { useApiList } from "@hr/ui/hooks/use-api";
import { OvertimeRequestDialog } from "@/components/overtime/overtime-request-dialog";
import { OvertimeTable } from "@/components/overtime/overtime-table";
import { useEmployeeOptions } from "@/hooks/use-employee-options";
import { useMasterData } from "@/hooks/use-master-data";
import { api } from "@/lib/api";

const PAGE_SIZE = 20;

/** FR-6.1 / FR-6.2 every overtime request of the team (all employees for HR), with detail and cancel. */
export function OvertimeRequestsView() {
  const t = useT();
  const { departments } = useMasterData();
  const employees = useEmployeeOptions();
  const [status, setStatus] = React.useState<OvertimeStatus | "">("");
  const [source, setSource] = React.useState<OvertimeSource | "">("");
  const [departmentId, setDepartmentId] = React.useState("");
  const [employee, setEmployee] = React.useState<SelectOption | null>(null);
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [viewId, setViewId] = React.useState<string | null>(null);

  React.useEffect(() => setPage(1), [status, source, departmentId, employee, startDate, endDate]);

  const load = React.useCallback(
    (signal: AbortSignal) =>
      api.overtime.listRequests(
        {
          status: status || undefined,
          source: source || undefined,
          departmentId: departmentId || undefined,
          employeeId: employee?.value || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          page,
          pageSize: PAGE_SIZE,
        },
        signal,
      ),
    [status, source, departmentId, employee, startDate, endDate, page],
  );
  const { state, reload } = useApiList(load, t("overtime.requestsLoadFailed"));

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={t("nav.overtimeRequests")}
        description={t("overtime.requestsDescription")}
      />
      <Card>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="or-status">{t("common.status")}</Label>
              <NativeSelect
                id="or-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as OvertimeStatus | "")}
              >
                <NativeSelectOption value="">{t("common.allStatuses")}</NativeSelectOption>
                {OVERTIME_STATUSES.map((s) => (
                  <NativeSelectOption key={s} value={s}>
                    {t(`overtimeStatus.${s}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="or-source">{t("overtime.source")}</Label>
              <NativeSelect
                id="or-source"
                value={source}
                onChange={(e) => setSource(e.target.value as OvertimeSource | "")}
              >
                <NativeSelectOption value="">{t("overtime.allSources")}</NativeSelectOption>
                {OVERTIME_SOURCES.map((s) => (
                  <NativeSelectOption key={s} value={s}>
                    {t(`overtimeSource.${s}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="or-dept">{t("employees.department")}</Label>
              <NativeSelect
                id="or-dept"
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
              >
                <NativeSelectOption value="">{t("employees.allDepartments")}</NativeSelectOption>
                {departments.map((d) => (
                  <NativeSelectOption key={d.id} value={d.id}>
                    {d.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="or-employee">{t("overtime.employee")}</Label>
              <SearchSelect
                id="or-employee"
                options={employees.options}
                value={employee}
                onChange={setEmployee}
                onSearch={employees.setQuery}
                placeholder={t("overtime.allEmployees")}
                emptyText={t("common.noResults")}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="or-from">{t("common.from")}</Label>
              <Input
                id="or-from"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="or-to">{t("common.to")}</Label>
              <Input
                id="or-to"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          {state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.items.length === 0 ? (
            <EmptyState message={t("overtime.requestsEmpty")} />
          ) : (
            <>
              <OvertimeTable items={state.items} onView={(r) => setViewId(r.id)} />
              <PaginationBar
                page={page}
                totalPages={state.pagination.totalPages}
                totalItems={state.pagination.totalItems}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>
      <OvertimeRequestDialog
        requestId={viewId}
        onClose={() => setViewId(null)}
        onChanged={reload}
      />
    </>
  );
}
