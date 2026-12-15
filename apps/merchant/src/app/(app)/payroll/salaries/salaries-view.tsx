"use client";

import * as React from "react";
import Link from "next/link";
import { SearchIcon } from "lucide-react";
import { useI18n } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent } from "@hr/ui/components/card";
import { Input } from "@hr/ui/components/input";
import { PageHeader } from "@hr/ui/components/page-header";
import { PaginationBar } from "@hr/ui/components/pagination-bar";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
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
import { ColHead } from "@/components/payroll/payroll-parts";
import { EmployeeStatusBadge } from "@/components/status-badges";
import { api } from "@/lib/api";

const PAGE_SIZE = 20;

/**
 * Pick an employee to manage their salary. Salaries are deliberately not listed here (one salary
 * request per row would be heavy and the employee list never carries pay data): search, then open.
 */
export function SalariesView() {
  const { t } = useI18n();
  const [search, setSearch] = React.useState("");
  const debounced = useDebouncedValue(search.trim(), 300);
  const [page, setPage] = React.useState(1);

  React.useEffect(() => setPage(1), [debounced]);

  const load = React.useCallback(
    (signal: AbortSignal) =>
      api.employees.list({ search: debounced || undefined, page, pageSize: PAGE_SIZE }, signal),
    [debounced, page],
  );
  const { state, reload } = useApiList(load, t("payroll.salaries.loadFailed"));

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={t("payroll.salaries.title")}
        description={t("payroll.salaries.description")}
      />
      <Card>
        <CardContent className="space-y-4">
          <div className="relative max-w-sm">
            <SearchIcon
              aria-hidden
              className="text-text-muted absolute top-1/2 left-3 size-4 -translate-y-1/2"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("payroll.salaries.search")}
              aria-label={t("payroll.salaries.search")}
              className="pl-9"
            />
          </div>
          <p className="text-caption text-text-muted">{t("payroll.salaries.hint")}</p>
          {state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.items.length === 0 ? (
            <EmptyState message={t("payroll.salaries.empty")} />
          ) : (
            <>
              <Table>
                <TableCaption className="sr-only">{t("payroll.salaries.caption")}</TableCaption>
                <TableHeader>
                  <TableRow>
                    <ColHead>{t("payroll.col.employee")}</ColHead>
                    <ColHead>{t("common.status")}</ColHead>
                    <ColHead className="w-32">
                      <span className="sr-only">{t("common.actions")}</span>
                    </ColHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell scope="row">
                        <div className="font-medium">{e.fullName}</div>
                        <div className="text-caption text-text-muted">{e.employeeNumber}</div>
                      </TableCell>
                      <TableCell>
                        <EmployeeStatusBadge status={e.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          nativeButton={false}
                          variant="outline"
                          size="sm"
                          aria-label={t("payroll.salaries.open", { name: e.fullName })}
                          render={<Link href={`/payroll/salaries/${encodeURIComponent(e.id)}`} />}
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
      </Card>
    </>
  );
}
