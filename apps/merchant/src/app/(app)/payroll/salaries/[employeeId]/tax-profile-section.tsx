"use client";

import * as React from "react";
import { PencilIcon } from "lucide-react";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { useAuth } from "@/components/auth-provider";
import { TaxProfileDialog } from "@/components/payroll/tax-profile-dialog";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";

function Flag({ label, on }: { label: string; on: boolean }) {
  const { t } = useI18n();
  return (
    <div>
      <dt className="text-text-muted">{label}</dt>
      <dd>
        <Badge variant={on ? "success" : "secondary"}>
          {t(on ? "payroll.taxProfile.enrolled" : "payroll.taxProfile.notEnrolled")}
        </Badge>
      </dd>
    </div>
  );
}

/** PTKP status, TER category (read-only), masked tax number and BPJS enrolment of an employee. */
export function TaxProfileSection({ employeeId }: { employeeId: string }) {
  const { t } = useI18n();
  const { can } = useAuth();
  const fmt = useFormat();
  const [editing, setEditing] = React.useState(false);

  const load = React.useCallback(
    (signal: AbortSignal) => api.payroll.getTaxProfile(employeeId, signal),
    [employeeId],
  );
  const { state, reload, setState } = useApiResource(load, t("payroll.taxProfile.loadFailed"));
  const canEdit = can("payroll.approve");

  let body: React.ReactNode;
  if (state.kind === "loading") body = <LoadingState rows={2} />;
  else if (state.kind === "forbidden") body = <ForbiddenState message={state.message} />;
  else if (state.kind !== "ok")
    body = (
      <ErrorState message={state.message} onRetry={state.kind === "error" ? reload : undefined} />
    );
  else {
    const p = state.data;
    body = p.configured ? (
      <dl className="text-small grid gap-x-6 gap-y-3 sm:grid-cols-2">
        <div>
          <dt className="text-text-muted">{t("payroll.taxProfile.ptkpStatus")}</dt>
          <dd className="font-medium">{p.ptkpStatus}</dd>
        </div>
        <div>
          <dt className="text-text-muted">{t("payroll.taxProfile.terCategory")}</dt>
          <dd className="font-medium">{p.terCategory || "—"}</dd>
        </div>
        <div>
          <dt className="text-text-muted">{t("payroll.taxProfile.taxNumber")}</dt>
          <dd className="font-medium tabular-nums">
            {p.hasTaxNumber ? p.taxNumberMasked : t("payroll.taxProfile.noTaxNumber")}
          </dd>
        </div>
        <Flag label={t("payroll.taxProfile.taxEnabled")} on={p.taxEnabled} />
        <Flag label={t("payroll.taxProfile.bpjsKesehatan")} on={p.bpjsKesehatan} />
        <Flag label={t("payroll.taxProfile.bpjsJht")} on={p.bpjsJht} />
        <Flag label={t("payroll.taxProfile.bpjsJp")} on={p.bpjsJp} />
        {p.updatedAt ? (
          <div>
            <dt className="text-text-muted">{t("payroll.bank.updatedAt")}</dt>
            <dd className="tabular-nums">{fmt.dateTime(p.updatedAt)}</dd>
          </div>
        ) : null}
      </dl>
    ) : (
      <div role="status" className="space-y-1">
        <p className="font-medium">{t("payroll.taxProfile.notSet")}</p>
        <p className="text-small text-text-muted">{t("payroll.taxProfile.notSetHint")}</p>
      </div>
    );
  }

  const profile = state.kind === "ok" ? state.data : null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("payroll.taxProfile.title")}</CardTitle>
        <CardDescription>{t("payroll.taxProfile.description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {body}
        {profile && canEdit ? (
          <Button variant="outline" onClick={() => setEditing(true)}>
            <PencilIcon aria-hidden />{" "}
            {t(profile.configured ? "payroll.taxProfile.edit" : "payroll.taxProfile.set")}
          </Button>
        ) : null}
      </CardContent>
      {profile && canEdit ? (
        <TaxProfileDialog
          employeeId={employeeId}
          profile={profile}
          open={editing}
          onOpenChange={setEditing}
          onSaved={(p) => setState({ kind: "ok", data: p })}
        />
      ) : null}
    </Card>
  );
}
