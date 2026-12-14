"use client";

import * as React from "react";
import { EyeIcon, PlusIcon } from "lucide-react";
import { LEAVE_REQUEST_STATUSES, type LeaveRequestStatus } from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent } from "@hr/ui/components/card";
import { Input } from "@hr/ui/components/input";
import { Label } from "@hr/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { PageHeader } from "@hr/ui/components/page-header";
import { PaginationBar } from "@hr/ui/components/pagination-bar";
import { SearchSelect, type SelectOption } from "@hr/ui/components/search-select";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { useApiList } from "@hr/ui/hooks/use-api";
import { useAuth } from "@/components/auth-provider";
import { FileLeaveDialog } from "@/components/leave/file-leave-dialog";
import { EmployeeCell, LeaveRange } from "@/components/leave/leave-parts";
import { LeaveRequestDialog } from "@/components/leave/leave-request-dialog";
import { LeaveStatusBadge } from "@/components/status-badges";
import { useFormat } from "@/components/tenant-provider";
import { useEmployeeOptions } from "@/hooks/use-employee-options";
import { useLeaveTypes } from "@/hooks/use-leave-types";
import { useMasterData } from "@/hooks/use-master-data";
import { api } from "@/lib/api";

const PAGE_SIZE = 20;

/** FR-5.4 / FR-5.5 every leave request of the team (all employees for HR), with detail and cancel. */
export function LeaveRequestsView() {
  const t = useT();
  const fmt = useFormat();
  const { departments } = useMasterData();
  const { types } = useLeaveTypes();
  const employees = useEmployeeOptions();
  const [status, setStatus] = React.useState<LeaveRequestStatus | "">("");
  const [departmentId, setDepartmentId] = React.useState("");
  const [leaveTypeId, setLeaveTypeId] = React.useState("");
  const [employee, setEmployee] = React.useState<SelectOption | null>(null);
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [viewId, setViewId] = React.useState<string | null>(null);
  const [fileOpen, setFileOpen] = React.useState(false);
  const { can } = useAuth();

  React.useEffect(
    () => setPage(1),
    [status, departmentId, leaveTypeId, employee, startDate, endDate],
  );

  const load = React.useCallback(
    (signal: AbortSignal) =>
      api.leave.listRequests(
        {
          status: status || undefined,
          departmentId: departmentId || undefined,
          leaveTypeId: leaveTypeId || undefined,
          employeeId: employee?.value || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          page,
          pageSize: PAGE_SIZE,
        },
        signal,
      ),
    [status, departmentId, leaveTypeId, employee, startDate, endDate, page],
  );
  const { state, reload } = useApiList(load, t("leave.requestsLoadFailed"));

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={t("nav.leaveRequests")}
        description={t("leave.requestsDescription")}
        actions={
          can("leave.manage") ? (
            <Button onClick={() => setFileOpen(true)}>
              <PlusIcon aria-hidden /> {t("leave.onBehalf.open")}
            </Button>
          ) : null
        }
      />
      <Card>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="lr-status">{t("common.status")}</Label>
              <NativeSelect
                id="lr-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as LeaveRequestStatus | "")}
              >
                <NativeSelectOption value="">{t("common.allStatuses")}</NativeSelectOption>
                {LEAVE_REQUEST_STATUSES.map((s) => (
                  <NativeSelectOption key={s} value={s}>
                    {t(`leaveStatus.${s}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="lr-dept">{t("employees.department")}</Label>
              <NativeSelect
                id="lr-dept"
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
              <Label htmlFor="lr-type">{t("leave.type")}</Label>
              <NativeSelect
                id="lr-type"
                value={leaveTypeId}
                onChange={(e) => setLeaveTypeId(e.target.value)}
              >
                <NativeSelectOption value="">{t("leave.allTypes")}</NativeSelectOption>
                {types.map((lt) => (
                  <NativeSelectOption key={lt.id} value={lt.id}>
                    {lt.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="lr-employee">{t("leave.employee")}</Label>
              <SearchSelect
                id="lr-employee"
                options={employees.options}
                value={employee}
                onChange={setEmployee}
                onSearch={employees.setQuery}
                placeholder={t("leave.allEmployees")}
                emptyText={t("common.noResults")}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="lr-from">{t("common.from")}</Label>
              <Input
                id="lr-from"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="lr-to">{t("common.to")}</Label>
              <Input
                id="lr-to"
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
            <EmptyState message={t("leave.requestsEmpty")} />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("leave.employee")}</TableHead>
                    <TableHead>{t("leave.type")}</TableHead>
                    <TableHead>{t("leave.dates")}</TableHead>
                    <TableHead>{t("common.status")}</TableHead>
                    <TableHead>{t("attendance.time", { zone: fmt.zone })}</TableHead>
                    <TableHead className="w-16 text-right">
                      <span className="sr-only">{t("common.actions")}</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((r) => (
                    <TableRow key={r.id} className="align-top">
                      <TableCell>
                        <EmployeeCell name={r.employeeName} number={r.employeeNumber} />
                      </TableCell>
                      <TableCell>{r.leaveTypeName}</TableCell>
                      <TableCell>
                        <LeaveRange request={r} />
                      </TableCell>
                      <TableCell>
                        <LeaveStatusBadge status={r.status} />
                      </TableCell>
                      <TableCell className="tabular-nums">{fmt.dateTime(r.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t("leave.view", { name: r.employeeName })}
                          onClick={() => setViewId(r.id)}
                        >
                          <EyeIcon aria-hidden />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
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
      <LeaveRequestDialog requestId={viewId} onClose={() => setViewId(null)} onChanged={reload} />
      <FileLeaveDialog
        open={fileOpen}
        onOpenChange={setFileOpen}
        types={types}
        today={fmt.today()}
        onSaved={reload}
      />
    </>
  );
}
