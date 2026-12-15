"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeftIcon, PencilIcon } from "lucide-react";
import { useI18n } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { PageHeader } from "@hr/ui/components/page-header";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { useAuth } from "@/components/auth-provider";
import { ColHead, Money } from "@/components/payroll/payroll-parts";
import { SalaryDialog } from "@/components/payroll/salary-dialog";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";
import { BankAccountSection } from "./bank-account-section";
import { PayItemsSection } from "./pay-items-section";
import { TaxProfileSection } from "./tax-profile-section";

/** One employee's current salary, salary history and recurring pay items. */
export function SalaryDetailView() {
  const { t } = useI18n();
  const { can } = useAuth();
  const fmt = useFormat();
  const { employeeId } = useParams<{ employeeId: string }>();
  const [changing, setChanging] = React.useState(false);

  const load = React.useCallback(
    (signal: AbortSignal) => api.payroll.getSalary(employeeId, undefined, signal),
    [employeeId],
  );
  const { state, reload, setState } = useApiResource(load, t("payroll.salary.loadFailed"));

  const back = (
    <Button
      nativeButton={false}
      variant="ghost"
      size="sm"
      render={<Link href="/payroll/salaries" />}
    >
      <ArrowLeftIcon aria-hidden /> {t("payroll.salary.back")}
    </Button>
  );

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;
  if (state.kind === "loading")
    return (
      <>
        {back}
        <LoadingState rows={6} />
      </>
    );
  if (state.kind !== "ok")
    return (
      <>
        {back}
        <ErrorState
          message={state.kind === "notFound" ? t("payroll.salary.notFound") : state.message}
          onRetry={state.kind === "error" ? reload : undefined}
        />
      </>
    );

  const salary = state.data;
  const canManage = can("payroll.manage");
  return (
    <>
      <div>{back}</div>
      <PageHeader
        title={salary.employeeName}
        description={t("payroll.salary.description", { number: salary.employeeNumber })}
        actions={
          canManage ? (
            <Button onClick={() => setChanging(true)}>
              <PencilIcon aria-hidden />{" "}
              {t(salary.current ? "payroll.salary.change" : "payroll.salary.set")}
            </Button>
          ) : null
        }
      />
      <Card>
        <CardHeader>
          <CardDescription>{t("payroll.salary.current")}</CardDescription>
          {salary.current ? (
            <>
              <CardTitle className="text-h2 tabular-nums">
                <Money value={salary.current.baseSalary} />
              </CardTitle>
              <CardDescription>
                {t("payroll.salary.since", { date: fmt.date(salary.current.effectiveFrom) })}
              </CardDescription>
            </>
          ) : (
            <CardTitle role="status" className="text-body font-normal">
              {t("payroll.salary.none")}
            </CardTitle>
          )}
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("payroll.salary.history")}</CardTitle>
        </CardHeader>
        <CardContent>
          {salary.history.length === 0 ? (
            <EmptyState message={t("payroll.salary.historyEmpty")} />
          ) : (
            <Table>
              <TableCaption className="sr-only">{t("payroll.salary.historyCaption")}</TableCaption>
              <TableHeader>
                <TableRow>
                  <ColHead numeric>{t("payroll.salary.col.salary")}</ColHead>
                  <ColHead>{t("payroll.salary.col.from")}</ColHead>
                  <ColHead>{t("payroll.salary.col.note")}</ColHead>
                  <ColHead>{t("payroll.salary.col.recorded")}</ColHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {salary.history.map((h) => (
                  <TableRow key={h.id}>
                    <TableCell className="text-right">
                      <Money value={h.baseSalary} className="font-medium" />
                    </TableCell>
                    <TableCell className="tabular-nums">{fmt.date(h.effectiveFrom)}</TableCell>
                    <TableCell>{h.note || "—"}</TableCell>
                    <TableCell className="tabular-nums">{fmt.dateTime(h.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <BankAccountSection employeeId={employeeId} />

      <TaxProfileSection employeeId={employeeId} />

      <PayItemsSection employeeId={employeeId} />

      <SalaryDialog
        employeeId={employeeId}
        current={salary.current}
        today={fmt.today()}
        open={changing}
        onOpenChange={setChanging}
        onSaved={(s) => setState({ kind: "ok", data: s })}
      />
    </>
  );
}
