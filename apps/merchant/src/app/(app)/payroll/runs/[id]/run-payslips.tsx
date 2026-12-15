"use client";

import * as React from "react";
import { SearchIcon } from "lucide-react";
import type { PayslipSummaryOutput } from "@hr/api/merchant";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@hr/ui/components/card";
import { Input } from "@hr/ui/components/input";
import { PaginationBar } from "@hr/ui/components/pagination-bar";
import { EmptyState, ErrorState, LoadingState } from "@hr/ui/components/states";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { useApiList } from "@hr/ui/hooks/use-api";
import { useDebouncedValue } from "@hr/ui/hooks/use-debounced-value";
import { ColHead, Money } from "@/components/payroll/payroll-parts";
import { PayslipSheet } from "@/components/payroll/payslip-sheet";
import { api } from "@/lib/api";

const PAGE_SIZE = 20;

interface RunPayslipsProps {
  runId: string;
  /** Changes whenever the run was recalculated or changed, so the table reloads. */
  version: string;
}

/** Searchable, paged payslip table of a run; a row opens the payslip sheet. */
export function RunPayslips({ runId, version }: RunPayslipsProps) {
  const { t } = useI18n();
  const [search, setSearch] = React.useState("");
  const debounced = useDebouncedValue(search.trim(), 300);
  const [page, setPage] = React.useState(1);
  const [open, setOpen] = React.useState<PayslipSummaryOutput | null>(null);

  React.useEffect(() => setPage(1), [debounced]);

  const load = React.useCallback(
    (signal: AbortSignal) => {
      void version;
      return api.payroll.listPayslips(
        runId,
        { search: debounced || undefined, page, pageSize: PAGE_SIZE },
        signal,
      );
    },
    [runId, debounced, page, version],
  );
  const { state, reload } = useApiList(load, t("payroll.payslips.loadFailed"));

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("payroll.payslips.title")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative max-w-sm">
          <SearchIcon
            aria-hidden
            className="text-text-muted absolute top-1/2 left-3 size-4 -translate-y-1/2"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("payroll.payslips.search")}
            aria-label={t("payroll.payslips.search")}
            className="pl-9"
          />
        </div>
        {state.kind === "loading" ? (
          <LoadingState />
        ) : state.kind === "error" || state.kind === "forbidden" ? (
          <ErrorState message={state.message} onRetry={reload} />
        ) : state.items.length === 0 ? (
          <EmptyState
            message={t(debounced ? "payroll.payslips.emptySearch" : "payroll.payslips.empty")}
          />
        ) : (
          <>
            <Table>
              <TableCaption className="sr-only">{t("payroll.payslips.caption")}</TableCaption>
              <TableHeader>
                <TableRow>
                  <ColHead>{t("payroll.col.employee")}</ColHead>
                  <ColHead numeric>{t("payroll.col.baseSalary")}</ColHead>
                  <ColHead numeric>{t("payroll.col.overtime")}</ColHead>
                  <ColHead numeric>{t("payroll.col.gross")}</ColHead>
                  <ColHead numeric>{t("payroll.col.deductions")}</ColHead>
                  <ColHead numeric>{t("payroll.col.net")}</ColHead>
                  <ColHead>
                    <span className="sr-only">{t("common.actions")}</span>
                  </ColHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {state.items.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell scope="row">
                      <div className="font-medium">{p.employeeName}</div>
                      <div className="text-caption text-text-muted">{p.employeeNumber}</div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Money value={p.baseSalary} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Money value={p.overtimePay} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Money value={p.gross} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Money value={p.totalDeductions} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Money value={p.net} className="font-medium" />
                      <div className="flex flex-wrap justify-end gap-1">
                        {p.floored ? (
                          <Badge variant="warning">{t("payroll.flag.floored")}</Badge>
                        ) : null}
                        {p.warnings.length > 0 ? (
                          <Badge variant="warning" title={p.warnings.join("\n")}>
                            {t("payroll.flag.warnings")} ({p.warnings.length})
                          </Badge>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={t("payroll.payslips.view", { name: p.employeeName })}
                        onClick={() => setOpen(p)}
                      >
                        {t("common.open")}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <PaginationBar
              page={state.pagination.page}
              totalPages={state.pagination.totalPages}
              totalItems={state.pagination.totalItems}
              onPageChange={setPage}
            />
          </>
        )}
      </CardContent>
      <PayslipSheet runId={runId} payslip={open} onClose={() => setOpen(null)} />
    </Card>
  );
}
