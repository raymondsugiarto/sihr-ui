"use client";

import * as React from "react";
import { AlertTriangleIcon } from "lucide-react";
import { TER_CATEGORIES, type StatutoryTerOutput, type TerCategory } from "@hr/api/merchant";
import { useI18n } from "@hr/core/i18n";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { ColHead } from "@/components/payroll/payroll-parts";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";
import { cn } from "@hr/ui/lib/utils";
import { Count, DisclaimerNote, Percent, RuleStatus } from "./statutory-parts";
import { TerImport } from "./ter-import";

function CategoryCard({ category, data }: { category: TerCategory; data: StatutoryTerOutput }) {
  const { t } = useI18n();
  const fmt = useFormat();
  const missing = data.missingCategories.includes(category);
  const versions = data.items.filter((v) => v.category === category);
  return (
    <Card className={cn(missing && "border-danger border-2")} data-missing={missing || undefined}>
      <CardHeader>
        <CardTitle>{t("payroll.statutory.ter.category", { category })}</CardTitle>
        <CardDescription>{t(`payroll.statutory.ter.categoryHint.${category}`)}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {missing ? (
          <p role="alert" className="text-danger flex items-start gap-2 font-medium">
            <AlertTriangleIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
            {t("payroll.statutory.ter.missing", { category })}
          </p>
        ) : null}
        {versions.length > 0 ? (
          <Table>
            <TableCaption className="sr-only">
              {t("payroll.statutory.ter.caption", { category })}
            </TableCaption>
            <TableHeader>
              <TableRow>
                <ColHead>{t("payroll.statutory.col.from")}</ColHead>
                <ColHead numeric>{t("payroll.statutory.col.rows")}</ColHead>
                <ColHead numeric>{t("payroll.statutory.col.firstRate")}</ColHead>
                <ColHead numeric>{t("payroll.statutory.col.lastRate")}</ColHead>
                <ColHead>{t("common.status")}</ColHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {versions.map((v) => (
                <TableRow key={v.effectiveFrom}>
                  <TableCell scope="row" className="tabular-nums">
                    {fmt.date(v.effectiveFrom)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Count value={v.brackets.length} />
                  </TableCell>
                  <TableCell className="text-right">
                    {v.brackets[0] ? <Percent value={v.brackets[0].ratePercent} /> : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    {v.brackets.length > 0 ? (
                      <Percent value={v.brackets[v.brackets.length - 1]!.ratePercent} />
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>
                    <RuleStatus row={v} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : null}
      </CardContent>
    </Card>
  );
}

/** TER tables per category (A, B, C) with the import flow for tenant admins. */
export function TerTab({ canEdit, onChanged }: { canEdit: boolean; onChanged: () => void }) {
  const { t } = useI18n();
  const load = React.useCallback(
    (signal: AbortSignal) => api.payroll.getStatutoryTer(undefined, signal),
    [],
  );
  const { state, reload } = useApiResource(load, t("payroll.statutory.ter.loadFailed"));

  if (state.kind === "loading") return <LoadingState rows={4} />;
  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;
  if (state.kind !== "ok") return <ErrorState message={state.message} onRetry={reload} />;
  const data = state.data;
  return (
    <div className="space-y-4">
      <p className="text-small text-text-muted">{t("payroll.statutory.ter.description")}</p>
      {data.missingCategories.length > 0 ? (
        <p role="status" className="text-danger font-medium">
          {t("payroll.statutory.ter.missingSummary", {
            categories: data.missingCategories.join(", "),
          })}
        </p>
      ) : null}
      <div className="grid gap-4 xl:grid-cols-3">
        {TER_CATEGORIES.map((c) => (
          <CategoryCard key={c} category={c} data={data} />
        ))}
      </div>
      <DisclaimerNote text={data.disclaimer} />
      {canEdit ? (
        <TerImport
          onImported={() => {
            reload();
            onChanged();
          }}
        />
      ) : (
        <p className="text-caption text-text-muted">{t("payroll.statutory.readOnly")}</p>
      )}
    </div>
  );
}
