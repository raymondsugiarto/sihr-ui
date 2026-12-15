"use client";

import * as React from "react";
import { PencilIcon } from "lucide-react";
import { useI18n } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { useAuth } from "@/components/auth-provider";
import { BankAccountDialog } from "@/components/payroll/bank-account-dialog";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";

/** The bank account salary is paid to: masked number, "Not set" state and an edit dialog. */
export function BankAccountSection({ employeeId }: { employeeId: string }) {
  const { t } = useI18n();
  const { can } = useAuth();
  const fmt = useFormat();
  const [editing, setEditing] = React.useState(false);

  const load = React.useCallback(
    (signal: AbortSignal) => api.payroll.getBankAccount(employeeId, signal),
    [employeeId],
  );
  const { state, reload, setState } = useApiResource(load, t("payroll.bank.loadFailed"));
  const canManage = can("payroll.manage");

  let body: React.ReactNode;
  if (state.kind === "loading") body = <LoadingState rows={2} />;
  else if (state.kind === "forbidden") body = <ForbiddenState message={state.message} />;
  else if (state.kind !== "ok")
    body = (
      <ErrorState message={state.message} onRetry={state.kind === "error" ? reload : undefined} />
    );
  else {
    const a = state.data;
    body = a.configured ? (
      <dl className="text-small grid gap-x-6 gap-y-2 sm:grid-cols-2">
        <div>
          <dt className="text-text-muted">{t("payroll.bank.bankName")}</dt>
          <dd className="font-medium">
            {a.bankName}
            {a.bankCode ? ` (${a.bankCode})` : ""}
          </dd>
        </div>
        <div>
          <dt className="text-text-muted">{t("payroll.bank.accountNumber")}</dt>
          <dd className="font-medium tabular-nums">{a.accountNumberMasked}</dd>
        </div>
        <div>
          <dt className="text-text-muted">{t("payroll.bank.accountHolder")}</dt>
          <dd className="font-medium">{a.accountHolder}</dd>
        </div>
        {a.updatedAt ? (
          <div>
            <dt className="text-text-muted">{t("payroll.bank.updatedAt")}</dt>
            <dd className="tabular-nums">{fmt.dateTime(a.updatedAt)}</dd>
          </div>
        ) : null}
      </dl>
    ) : (
      <div role="status" className="space-y-1">
        <p className="font-medium">{t("payroll.bank.notSet")}</p>
        <p className="text-small text-text-muted">{t("payroll.bank.notSetHint")}</p>
      </div>
    );
  }

  const account = state.kind === "ok" ? state.data : null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("payroll.bank.title")}</CardTitle>
        <CardDescription>{t("payroll.bank.description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {body}
        {account && canManage ? (
          <Button variant="outline" onClick={() => setEditing(true)}>
            <PencilIcon aria-hidden />{" "}
            {t(account.configured ? "payroll.bank.edit" : "payroll.bank.set")}
          </Button>
        ) : null}
      </CardContent>
      {account && canManage ? (
        <BankAccountDialog
          employeeId={employeeId}
          account={account}
          open={editing}
          onOpenChange={setEditing}
          onSaved={(a) => setState({ kind: "ok", data: a })}
        />
      ) : null}
    </Card>
  );
}
