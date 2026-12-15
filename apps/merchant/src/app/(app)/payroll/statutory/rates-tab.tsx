"use client";

import * as React from "react";
import { PencilIcon, PlusIcon } from "lucide-react";
import type { StatutoryRateOutput } from "@hr/api/merchant";
import { useI18n } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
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
import { ColHead, Money } from "@/components/payroll/payroll-parts";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";
import { RateDialog } from "./rate-dialog";
import { DisclaimerNote, Percent, RuleStatus } from "./statutory-parts";

/** BPJS rate versions (kes, jht, jp, jkm) with an edit dialog. */
export function RatesTab({ canEdit, onChanged }: { canEdit: boolean; onChanged: () => void }) {
  const { t } = useI18n();
  const fmt = useFormat();
  const load = React.useCallback(
    (signal: AbortSignal) => api.payroll.listStatutoryRates(signal),
    [],
  );
  const { state, reload } = useApiResource(load, t("payroll.statutory.rates.loadFailed"));
  const [editing, setEditing] = React.useState<{ rate: StatutoryRateOutput | null } | null>(null);

  let body: React.ReactNode;
  if (state.kind === "loading") body = <LoadingState rows={4} />;
  else if (state.kind === "forbidden") body = <ForbiddenState message={state.message} />;
  else if (state.kind !== "ok") body = <ErrorState message={state.message} onRetry={reload} />;
  else if (state.data.items.length === 0)
    body = <EmptyState message={t("payroll.statutory.rates.empty")} />;
  else
    body = (
      <>
        <Table>
          <TableCaption className="sr-only">{t("payroll.statutory.rates.caption")}</TableCaption>
          <TableHeader>
            <TableRow>
              <ColHead>{t("payroll.statutory.col.program")}</ColHead>
              <ColHead>{t("payroll.statutory.col.from")}</ColHead>
              <ColHead numeric>{t("payroll.statutory.col.employee")}</ColHead>
              <ColHead numeric>{t("payroll.statutory.col.employer")}</ColHead>
              <ColHead numeric>{t("payroll.statutory.col.wageCap")}</ColHead>
              <ColHead>{t("common.status")}</ColHead>
              {canEdit ? <ColHead>{t("common.actions")}</ColHead> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {state.data.items.map((r) => (
              <TableRow key={r.id}>
                <TableCell scope="row" className="font-medium">
                  {t(`payroll.statutory.program.${r.program}`)}
                </TableCell>
                <TableCell className="tabular-nums">{fmt.date(r.effectiveFrom)}</TableCell>
                <TableCell className="text-right">
                  <Percent value={r.employeePercent} />
                </TableCell>
                <TableCell className="text-right">
                  <Percent value={r.employerPercent} />
                </TableCell>
                <TableCell className="text-right">
                  {r.wageCap > 0 ? <Money value={r.wageCap} /> : t("payroll.statutory.noCap")}
                </TableCell>
                <TableCell>
                  <RuleStatus row={r} />
                </TableCell>
                {canEdit ? (
                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditing({ rate: r })}
                      aria-label={t("payroll.statutory.rates.editFor", {
                        program: t(`payroll.statutory.program.${r.program}`),
                        date: fmt.date(r.effectiveFrom),
                      })}
                    >
                      <PencilIcon aria-hidden /> {t("common.edit")}
                    </Button>
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <DisclaimerNote text={state.data.disclaimer} />
      </>
    );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("payroll.statutory.rates.title")}</CardTitle>
        <CardDescription>{t("payroll.statutory.rates.description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {canEdit ? (
          <Button variant="outline" onClick={() => setEditing({ rate: null })}>
            <PlusIcon aria-hidden /> {t("payroll.statutory.rates.add")}
          </Button>
        ) : null}
        {body}
      </CardContent>
      {canEdit ? (
        <RateDialog
          rate={editing?.rate ?? null}
          open={editing !== null}
          onOpenChange={(o) => !o && setEditing(null)}
          onSaved={() => {
            reload();
            onChanged();
          }}
        />
      ) : null}
    </Card>
  );
}
