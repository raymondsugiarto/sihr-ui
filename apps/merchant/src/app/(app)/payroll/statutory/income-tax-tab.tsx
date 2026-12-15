"use client";

import * as React from "react";
import { PencilIcon } from "lucide-react";
import type { BracketVersionOutput, PtkpVersionOutput } from "@hr/api/merchant";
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
import { useApiResource, type ResourceState } from "@hr/ui/hooks/use-api";
import { ColHead, Money } from "@/components/payroll/payroll-parts";
import { api } from "@/lib/api";
import { BracketsDialog } from "./brackets-dialog";
import { PtkpDialog } from "./ptkp-dialog";
import { DisclaimerNote, Percent, VersionHeading } from "./statutory-parts";

/** Renders the loading / forbidden / error states of a resource, or its body. */
function Resource<T>({
  state,
  reload,
  children,
}: {
  state: ResourceState<T>;
  reload: () => void;
  children: (data: T) => React.ReactNode;
}) {
  if (state.kind === "loading") return <LoadingState rows={4} />;
  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;
  if (state.kind !== "ok") return <ErrorState message={state.message} onRetry={reload} />;
  return <>{children(state.data)}</>;
}

function PtkpCard({ canEdit, onChanged }: { canEdit: boolean; onChanged: () => void }) {
  const { t } = useI18n();
  const load = React.useCallback(
    (signal: AbortSignal) => api.payroll.listStatutoryPtkp(signal),
    [],
  );
  const { state, reload } = useApiResource(load, t("payroll.statutory.ptkp.loadFailed"));
  const [editing, setEditing] = React.useState<PtkpVersionOutput | null>(null);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("payroll.statutory.ptkp.title")}</CardTitle>
        <CardDescription>{t("payroll.statutory.ptkp.description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <Resource state={state} reload={reload}>
          {(data) =>
            data.items.length === 0 ? (
              <EmptyState message={t("payroll.statutory.ptkp.empty")} />
            ) : (
              <>
                {data.items.map((v) => (
                  <section key={v.effectiveFrom} className="space-y-2">
                    <VersionHeading
                      effectiveFrom={v.effectiveFrom}
                      row={v}
                      actions={
                        canEdit ? (
                          <Button variant="outline" size="sm" onClick={() => setEditing(v)}>
                            <PencilIcon aria-hidden /> {t("payroll.statutory.ptkp.edit")}
                          </Button>
                        ) : null
                      }
                    />
                    <Table>
                      <TableCaption className="sr-only">
                        {t("payroll.statutory.ptkp.caption")}
                      </TableCaption>
                      <TableHeader>
                        <TableRow>
                          <ColHead>{t("payroll.statutory.col.ptkpStatus")}</ColHead>
                          <ColHead>{t("payroll.statutory.col.terCategory")}</ColHead>
                          <ColHead numeric>{t("payroll.statutory.col.annual")}</ColHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {v.values.map((x) => (
                          <TableRow key={x.status}>
                            <TableCell scope="row" className="font-medium">
                              {x.status}
                            </TableCell>
                            <TableCell>{x.terCategory}</TableCell>
                            <TableCell className="text-right">
                              <Money value={x.annualAmount} />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </section>
                ))}
                <DisclaimerNote text={data.disclaimer} />
              </>
            )
          }
        </Resource>
      </CardContent>
      {canEdit ? (
        <PtkpDialog
          version={editing}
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

function BracketsCard({ canEdit, onChanged }: { canEdit: boolean; onChanged: () => void }) {
  const { t } = useI18n();
  const load = React.useCallback(
    (signal: AbortSignal) => api.payroll.listStatutoryBrackets(signal),
    [],
  );
  const { state, reload } = useApiResource(load, t("payroll.statutory.brackets.loadFailed"));
  const [editing, setEditing] = React.useState<BracketVersionOutput | null>(null);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("payroll.statutory.brackets.title")}</CardTitle>
        <CardDescription>{t("payroll.statutory.brackets.description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <Resource state={state} reload={reload}>
          {(data) =>
            data.items.length === 0 ? (
              <EmptyState message={t("payroll.statutory.brackets.empty")} />
            ) : (
              <>
                {data.items.map((v) => (
                  <section key={v.effectiveFrom} className="space-y-2">
                    <VersionHeading
                      effectiveFrom={v.effectiveFrom}
                      row={v}
                      actions={
                        canEdit ? (
                          <Button variant="outline" size="sm" onClick={() => setEditing(v)}>
                            <PencilIcon aria-hidden /> {t("payroll.statutory.brackets.edit")}
                          </Button>
                        ) : null
                      }
                    />
                    <Table>
                      <TableCaption className="sr-only">
                        {t("payroll.statutory.brackets.caption")}
                      </TableCaption>
                      <TableHeader>
                        <TableRow>
                          <ColHead numeric>{t("payroll.statutory.col.lower")}</ColHead>
                          <ColHead numeric>{t("payroll.statutory.col.upper")}</ColHead>
                          <ColHead numeric>{t("payroll.statutory.col.rate")}</ColHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {v.brackets.map((b) => (
                          <TableRow key={b.lowerBound}>
                            <TableCell className="text-right">
                              <Money value={b.lowerBound} />
                            </TableCell>
                            <TableCell className="text-right">
                              {b.upperBound === null ? (
                                t("payroll.statutory.noLimit")
                              ) : (
                                <Money value={b.upperBound} />
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <Percent value={b.ratePercent} />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </section>
                ))}
                <DisclaimerNote text={data.disclaimer} />
              </>
            )
          }
        </Resource>
      </CardContent>
      {canEdit ? (
        <BracketsDialog
          version={editing}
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

/** Income tax tab: PTKP table and the progressive PPh 21 brackets, both effective dated. */
export function IncomeTaxTab({ canEdit, onChanged }: { canEdit: boolean; onChanged: () => void }) {
  return (
    <div className="space-y-4">
      <PtkpCard canEdit={canEdit} onChanged={onChanged} />
      <BracketsCard canEdit={canEdit} onChanged={onChanged} />
    </div>
  );
}
