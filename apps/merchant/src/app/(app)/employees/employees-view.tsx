"use client";

import * as React from "react";
import Link from "next/link";
import { DownloadIcon, Loader2Icon, PlusIcon, SearchIcon, UploadIcon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage, saveDownload } from "@hr/api/core";
import {
  EMPLOYEE_STATUSES,
  EMPLOYMENT_TYPES,
  type EmployeeStatus,
  type EmploymentType,
  type ListEmployeesInput,
} from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent } from "@hr/ui/components/card";
import { Input } from "@hr/ui/components/input";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { PageHeader } from "@hr/ui/components/page-header";
import { PaginationBar } from "@hr/ui/components/pagination-bar";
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
import { useDebouncedValue } from "@hr/ui/hooks/use-debounced-value";
import { useAuth } from "@/components/auth-provider";
import { EmployeeStatusBadge } from "@/components/status-badges";
import { useFormat } from "@/components/tenant-provider";
import { useMasterData } from "@/hooks/use-master-data";
import { api } from "@/lib/api";

const PAGE_SIZE = 20;

export function EmployeesView() {
  const t = useT();
  const fmt = useFormat();
  const { can, user } = useAuth();
  const canWrite = can("employee.write");
  const { departments, positions, workLocations } = useMasterData();
  const [search, setSearch] = React.useState("");
  const debounced = useDebouncedValue(search.trim(), 300);
  const [departmentId, setDepartmentId] = React.useState("");
  const [positionId, setPositionId] = React.useState("");
  const [workLocationId, setWorkLocationId] = React.useState("");
  const [status, setStatus] = React.useState<EmployeeStatus | "">("active");
  const [employmentType, setEmploymentType] = React.useState<EmploymentType | "">("");
  const [page, setPage] = React.useState(1);
  const [exporting, setExporting] = React.useState(false);

  const filters: ListEmployeesInput = React.useMemo(
    () => ({
      search: debounced || undefined,
      departmentId: departmentId || undefined,
      positionId: positionId || undefined,
      workLocationId: workLocationId || undefined,
      status: status || undefined,
      employmentType: employmentType || undefined,
    }),
    [debounced, departmentId, positionId, workLocationId, status, employmentType],
  );

  React.useEffect(() => setPage(1), [filters]);

  const load = React.useCallback(
    (signal: AbortSignal) => api.employees.list({ ...filters, page, pageSize: PAGE_SIZE }, signal),
    [filters, page],
  );
  const { state, reload } = useApiList(load, t("employees.loadFailed"));

  async function exportCsv() {
    setExporting(true);
    try {
      saveDownload(await api.employees.exportCsv(filters), "employees.csv");
      toast.success(t("employees.exported"));
    } catch (err) {
      toast.error(errorMessage(err, t("employees.exportFailed")));
    } finally {
      setExporting(false);
    }
  }

  const name = (list: Array<{ id: string; name: string }>, id: string | null) =>
    list.find((x) => x.id === id)?.name ?? "—";

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={t("nav.employees")}
        description={
          user?.role === "manager" ? t("employees.descriptionManager") : t("employees.description")
        }
        actions={
          canWrite ? (
            <>
              <Button variant="outline" onClick={exportCsv} disabled={exporting}>
                {exporting ? (
                  <Loader2Icon aria-hidden className="animate-spin" />
                ) : (
                  <DownloadIcon aria-hidden />
                )}
                {t("employees.exportCsv")}
              </Button>
              <Button
                nativeButton={false}
                variant="outline"
                render={<Link href="/employees/import" />}
              >
                <UploadIcon aria-hidden /> {t("employees.importCsv")}
              </Button>
              <Button nativeButton={false} render={<Link href="/employees/new" />}>
                <PlusIcon aria-hidden /> {t("employees.new")}
              </Button>
            </>
          ) : null
        }
      />
      <Card>
        <CardContent className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <div className="relative sm:col-span-2 lg:col-span-1 xl:col-span-2">
              <SearchIcon
                aria-hidden
                className="text-text-muted absolute top-1/2 left-3 size-4 -translate-y-1/2"
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("employees.searchPlaceholder")}
                aria-label={t("employees.searchPlaceholder")}
                className="pl-9"
              />
            </div>
            <NativeSelect
              className="w-full"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              aria-label={t("employees.department")}
            >
              <NativeSelectOption value="">{t("employees.allDepartments")}</NativeSelectOption>
              {departments.map((d) => (
                <NativeSelectOption key={d.id} value={d.id}>
                  {d.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <NativeSelect
              className="w-full"
              value={positionId}
              onChange={(e) => setPositionId(e.target.value)}
              aria-label={t("employees.position")}
            >
              <NativeSelectOption value="">{t("employees.allPositions")}</NativeSelectOption>
              {positions.map((p) => (
                <NativeSelectOption key={p.id} value={p.id}>
                  {p.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <NativeSelect
              className="w-full"
              value={workLocationId}
              onChange={(e) => setWorkLocationId(e.target.value)}
              aria-label={t("employees.workLocation")}
            >
              <NativeSelectOption value="">{t("employees.allLocations")}</NativeSelectOption>
              {workLocations.map((w) => (
                <NativeSelectOption key={w.id} value={w.id}>
                  {w.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <div className="grid grid-cols-2 gap-2">
              <NativeSelect
                className="w-full"
                value={status}
                onChange={(e) => setStatus(e.target.value as EmployeeStatus | "")}
                aria-label={t("common.status")}
              >
                <NativeSelectOption value="">{t("common.allStatuses")}</NativeSelectOption>
                {EMPLOYEE_STATUSES.map((s) => (
                  <NativeSelectOption key={s} value={s}>
                    {t(`employeeStatus.${s}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <NativeSelect
                className="w-full"
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value as EmploymentType | "")}
                aria-label={t("employees.employmentType")}
              >
                <NativeSelectOption value="">{t("employees.allTypes")}</NativeSelectOption>
                {EMPLOYMENT_TYPES.map((s) => (
                  <NativeSelectOption key={s} value={s}>
                    {t(`employmentType.${s}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
          </div>

          {state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.items.length === 0 ? (
            <EmptyState message={t("employees.empty")} />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("employees.employeeNumber")}</TableHead>
                    <TableHead>{t("common.name")}</TableHead>
                    <TableHead>{t("employees.department")}</TableHead>
                    <TableHead>{t("employees.position")}</TableHead>
                    <TableHead>{t("employees.employmentType")}</TableHead>
                    <TableHead>{t("employees.joinDate")}</TableHead>
                    <TableHead>{t("common.status")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell className="font-mono">{e.employeeNumber}</TableCell>
                      <TableCell>
                        <Link
                          href={`/employees/${e.id}`}
                          className="text-primary font-medium underline-offset-4 hover:underline"
                        >
                          {e.fullName}
                        </Link>
                        <div className="text-caption text-text-muted">{e.email || "—"}</div>
                      </TableCell>
                      <TableCell>{name(departments, e.departmentId)}</TableCell>
                      <TableCell>{name(positions, e.positionId)}</TableCell>
                      <TableCell>{t(`employmentType.${e.employmentType}`)}</TableCell>
                      <TableCell className="tabular-nums">{fmt.date(e.joinDate)}</TableCell>
                      <TableCell>
                        <EmployeeStatusBadge status={e.status} />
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
    </>
  );
}
