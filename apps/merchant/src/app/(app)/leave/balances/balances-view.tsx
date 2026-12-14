"use client";

import * as React from "react";
import { PencilIcon, PlusIcon, SparklesIcon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage, saveDownload, type ExportFormat } from "@hr/api/core";
import type { LeaveBalanceOutput } from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent } from "@hr/ui/components/card";
import { Checkbox } from "@hr/ui/components/checkbox";
import { ConfirmDialog } from "@hr/ui/components/confirm-dialog";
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
import { ExportButtons } from "@/components/export-buttons";
import { useAuth } from "@/components/auth-provider";
import { useFormat } from "@/components/tenant-provider";
import { EmployeeCell } from "@/components/leave/leave-parts";
import { useEmployeeOptions } from "@/hooks/use-employee-options";
import { useLeaveTypes } from "@/hooks/use-leave-types";
import { useMasterData } from "@/hooks/use-master-data";
import { api } from "@/lib/api";
import { formatUnits, yearOptions } from "@/lib/leave";
import { AllocateDialog, type AllocatePreset } from "./allocate-dialog";

const PAGE_SIZE = 20;

/** FR-5.2 / FR-5.7 balance report with allocation (HR) and CSV export. */
export function BalancesView() {
  const t = useT();
  const fmt = useFormat();
  const { can } = useAuth();
  const canManage = can("leave.manage");
  const { departments } = useMasterData();
  const { types } = useLeaveTypes();
  const employees = useEmployeeOptions();
  const today = fmt.today();

  const [year, setYear] = React.useState<number | null>(null);
  const [departmentId, setDepartmentId] = React.useState("");
  const [leaveTypeId, setLeaveTypeId] = React.useState("");
  const [employee, setEmployee] = React.useState<SelectOption | null>(null);
  const [page, setPage] = React.useState(1);
  const [allocate, setAllocate] = React.useState<AllocatePreset | null>(null);
  const [yearOpen, setYearOpen] = React.useState(false);

  // The tenant's current year (known once settings are loaded).
  const currentYear = Number(today.slice(0, 4));
  const effectiveYear = year ?? currentYear;
  React.useEffect(() => setPage(1), [effectiveYear, departmentId, leaveTypeId, employee]);

  const filters = React.useMemo(
    () => ({
      year: effectiveYear,
      departmentId: departmentId || undefined,
      leaveTypeId: leaveTypeId || undefined,
      employeeId: employee?.value || undefined,
    }),
    [effectiveYear, departmentId, leaveTypeId, employee],
  );
  const load = React.useCallback(
    (signal: AbortSignal) =>
      api.leave.listBalances({ ...filters, page, pageSize: PAGE_SIZE }, signal),
    [filters, page],
  );
  const { state, reload } = useApiList(load, t("leave.balances.loadFailed"));

  async function exportAs(format: ExportFormat) {
    try {
      saveDownload(
        await api.leave.exportBalances(filters, format),
        `leave-balances-${effectiveYear}.${format}`,
      );
    } catch (err) {
      toast.error(errorMessage(err, t("leave.balances.exportFailed")));
    }
  }

  const openAllocate = (row?: LeaveBalanceOutput) =>
    setAllocate(
      row
        ? {
            employee: {
              value: row.employeeId,
              label: row.employeeName,
              description: row.employeeNumber,
            },
            leaveTypeId: row.leaveTypeId,
            year: row.year,
            entitlement: row.entitlement,
          }
        : { employee: null, leaveTypeId: leaveTypeId, year: effectiveYear },
    );

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={t("nav.leaveBalances")}
        description={t("leave.balances.description")}
        actions={
          <>
            <ExportButtons onExport={exportAs} />
            {canManage ? (
              <>
                <Button variant="outline" onClick={() => setYearOpen(true)}>
                  <SparklesIcon aria-hidden /> {t("leave.balances.allocateYear")}
                </Button>
                <Button onClick={() => openAllocate()}>
                  <PlusIcon aria-hidden /> {t("leave.balances.allocate")}
                </Button>
              </>
            ) : null}
          </>
        }
      />
      <Card>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="lb-year">{t("leave.balances.year")}</Label>
              <NativeSelect
                id="lb-year"
                value={effectiveYear}
                onChange={(e) => setYear(Number(e.target.value))}
              >
                {(yearOptions(today).includes(effectiveYear)
                  ? yearOptions(today)
                  : [effectiveYear, ...yearOptions(today)]
                ).map((y) => (
                  <NativeSelectOption key={y} value={y}>
                    {y}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="lb-dept">{t("employees.department")}</Label>
              <NativeSelect
                id="lb-dept"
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
              <Label htmlFor="lb-type">{t("leave.type")}</Label>
              <NativeSelect
                id="lb-type"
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
              <Label htmlFor="lb-employee">{t("leave.employee")}</Label>
              <SearchSelect
                id="lb-employee"
                options={employees.options}
                value={employee}
                onChange={setEmployee}
                onSearch={employees.setQuery}
                placeholder={t("leave.allEmployees")}
                emptyText={t("common.noResults")}
              />
            </div>
          </div>

          {state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.items.length === 0 ? (
            <EmptyState message={t("leave.balances.empty")} />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("leave.employee")}</TableHead>
                    <TableHead>{t("employees.department")}</TableHead>
                    <TableHead>{t("leave.type")}</TableHead>
                    <TableHead className="text-right">{t("leave.balances.entitlement")}</TableHead>
                    <TableHead className="text-right">{t("leave.balances.used")}</TableHead>
                    <TableHead className="text-right">{t("leave.balances.pending")}</TableHead>
                    <TableHead className="text-right">{t("leave.balances.remaining")}</TableHead>
                    {canManage ? (
                      <TableHead className="w-16 text-right">
                        <span className="sr-only">{t("common.actions")}</span>
                      </TableHead>
                    ) : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((b) => (
                    <TableRow key={b.id} className="tabular-nums">
                      <TableCell>
                        <EmployeeCell name={b.employeeName} number={b.employeeNumber} />
                      </TableCell>
                      <TableCell>{b.departmentName || "—"}</TableCell>
                      <TableCell>
                        {b.leaveTypeName}
                        <div className="text-caption text-text-muted font-mono">
                          {b.leaveTypeCode}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">{formatUnits(b.entitlement)}</TableCell>
                      <TableCell className="text-right">{formatUnits(b.used)}</TableCell>
                      <TableCell className="text-right">{formatUnits(b.pending)}</TableCell>
                      <TableCell
                        className={
                          b.remaining < 0
                            ? "text-danger text-right font-medium"
                            : "text-right font-medium"
                        }
                      >
                        {formatUnits(b.remaining)}
                      </TableCell>
                      {canManage ? (
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t("leave.balances.adjustItem", { name: b.employeeName })}
                            onClick={() => openAllocate(b)}
                          >
                            <PencilIcon aria-hidden />
                          </Button>
                        </TableCell>
                      ) : null}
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
      {canManage ? (
        <>
          <AllocateDialog
            open={allocate !== null}
            onOpenChange={(o) => !o && setAllocate(null)}
            preset={allocate ?? { employee: null, leaveTypeId: "", year: effectiveYear }}
            today={today}
            types={types}
            onSaved={reload}
          />
          <AllocateYearDialog
            open={yearOpen}
            onOpenChange={setYearOpen}
            year={effectiveYear}
            leaveTypeId={leaveTypeId}
            departmentId={departmentId}
            onDone={reload}
          />
        </>
      ) : null}
    </>
  );
}

/** Confirmation for "allocate year": uses the year, type and department currently filtered. */
function AllocateYearDialog({
  open,
  onOpenChange,
  year,
  leaveTypeId,
  departmentId,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  year: number;
  leaveTypeId: string;
  departmentId: string;
  onDone: () => void;
}) {
  const t = useT();
  const { types } = useLeaveTypes();
  const { departments } = useMasterData();
  const typeName =
    types.find((lt) => lt.id === leaveTypeId)?.name ?? t("leave.balances.allTypesOption");
  const deptName =
    departments.find((d) => d.id === departmentId)?.name ?? t("employees.allDepartments");
  const [proRate, setProRate] = React.useState(false);
  const [carryOver, setCarryOver] = React.useState(false);
  const [carryMax, setCarryMax] = React.useState("5");
  const carryValue = Number(carryMax);
  const carryInvalid = carryOver && !(carryValue > 0 && carryValue <= 365);

  async function run() {
    if (carryInvalid) {
      toast.error(t("leave.balances.carryOverMaxInvalid"));
      throw new Error("invalid carry-over limit");
    }
    try {
      const out = await api.leave.allocateYear({
        year,
        leaveTypeId: leaveTypeId || undefined,
        departmentId: departmentId || undefined,
        proRate: proRate || undefined,
        carryOver: carryOver || undefined,
        carryOverMax: carryOver ? carryValue : undefined,
      });
      toast.success(
        t("leave.balances.yearDone", {
          created: out.created,
          skipped: out.skipped,
          year: out.year,
        }) +
          (out.carriedDays > 0
            ? " " + t("leave.balances.yearCarried", { days: out.carriedDays })
            : ""),
      );
      onDone();
    } catch (err) {
      toast.error(errorMessage(err, t("leave.balances.yearFailed")));
      throw err;
    }
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("leave.balances.yearTitle", { year })}
      description={t("leave.balances.yearDescription")}
      confirmLabel={t("leave.balances.yearConfirm")}
      onConfirm={run}
    >
      <ul className="text-small space-y-1">
        <li>
          {t("leave.type")}: <span className="font-medium">{typeName}</span>
        </li>
        <li>
          {t("employees.department")}: <span className="font-medium">{deptName}</span>
        </li>
      </ul>
      <div className="mt-4 space-y-3">
        <Label className="flex min-h-10 items-center gap-2">
          <Checkbox checked={proRate} onCheckedChange={(c) => setProRate(c === true)} />
          {t("leave.balances.proRate")}
        </Label>
        <p className="text-small text-text-muted -mt-2 ml-6">{t("leave.balances.proRateHint")}</p>
        <Label className="flex min-h-10 items-center gap-2">
          <Checkbox checked={carryOver} onCheckedChange={(c) => setCarryOver(c === true)} />
          {t("leave.balances.carryOver")}
        </Label>
        {carryOver ? (
          <div className="ml-6 space-y-1">
            <Label htmlFor="carry-max">{t("leave.balances.carryOverMax")}</Label>
            <Input
              id="carry-max"
              type="number"
              inputMode="decimal"
              min={0.5}
              max={365}
              step={0.5}
              value={carryMax}
              aria-invalid={carryInvalid}
              onChange={(e) => setCarryMax(e.target.value)}
              className="w-32"
            />
          </div>
        ) : null}
      </div>
    </ConfirmDialog>
  );
}
