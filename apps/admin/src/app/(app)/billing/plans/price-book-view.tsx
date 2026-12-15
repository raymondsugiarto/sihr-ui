"use client";

import * as React from "react";
import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import type { PlanOutput, PlanPriceOutput } from "@hr/api/platform";
import { formatCivilDate, formatNumber } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Money } from "@hr/ui/components/billing/invoice-parts";
import { Badge } from "@hr/ui/components/badge";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@hr/ui/components/card";
import { ConfirmDialog } from "@hr/ui/components/confirm-dialog";
import { PageHeader } from "@hr/ui/components/page-header";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { loadAllPages, useApiResource } from "@hr/ui/hooks/use-api";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import { priceVersionPhase, todayLocal } from "@/lib/billing";
import { PriceVersionDialog } from "./price-version-dialog";

interface BookData {
  plans: PlanOutput[];
  prices: PlanPriceOutput[];
}

export function PriceBookView() {
  const { t, locale } = useI18n();
  const { can } = useAuth();
  const write = can("billing.write");
  const load = React.useCallback(async (signal: AbortSignal): Promise<BookData> => {
    const [plans, prices] = await Promise.all([
      loadAllPages((page) => api.plans.list({ page, pageSize: 100 }, signal)),
      loadAllPages((page) => api.billing.planPrices.list({ page, pageSize: 100 }, signal)),
    ]);
    return { plans, prices };
  }, []);
  const { state, reload } = useApiResource(load, t("admin.billing.prices.loadFailed"));
  const [dialog, setDialog] = React.useState<{
    plan: PlanOutput;
    version: PlanPriceOutput | null;
  } | null>(null);
  const [deleting, setDeleting] = React.useState<PlanPriceOutput | null>(null);
  const today = todayLocal();

  async function doDelete() {
    if (!deleting) return;
    try {
      await api.billing.planPrices.remove(deleting.id);
      toast.success(t("admin.billing.prices.deleted"));
      reload();
    } catch (err) {
      toast.error(errorMessage(err, t("admin.billing.prices.deleteFailed")));
      throw err;
    }
  }

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={t("admin.nav.priceBook")}
        description={t("admin.billing.prices.description")}
      />
      {state.kind === "loading" ? (
        <LoadingState rows={6} />
      ) : state.kind === "error" || state.kind === "notFound" ? (
        <ErrorState message={state.message} onRetry={reload} />
      ) : state.data.plans.length === 0 ? (
        <EmptyState message={t("admin.billing.prices.noPlans")} />
      ) : (
        state.data.plans.map((plan) => {
          const versions = state.data.prices
            .filter((p) => p.planId === plan.id)
            .sort((a, b) => (b.effectiveFrom ?? "").localeCompare(a.effectiveFrom ?? ""));
          return (
            <Card key={plan.id}>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <CardTitle>
                  {plan.name} <span className="text-text-muted font-mono text-sm">{plan.code}</span>
                </CardTitle>
                {write ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDialog({ plan, version: null })}
                  >
                    <PlusIcon aria-hidden /> {t("admin.billing.prices.newFor")}
                  </Button>
                ) : null}
              </CardHeader>
              <CardContent>
                {versions.length === 0 ? (
                  <EmptyState message={t("admin.billing.prices.empty")} />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("admin.billing.prices.effectiveFrom")}</TableHead>
                        <TableHead className="text-right">
                          {t("admin.billing.prices.monthly")}
                        </TableHead>
                        <TableHead className="text-right">
                          {t("admin.billing.prices.annual")}
                        </TableHead>
                        <TableHead className="text-right">
                          {t("admin.billing.prices.included")}
                        </TableHead>
                        <TableHead className="text-right">
                          {t("admin.billing.prices.perEmployee")}
                        </TableHead>
                        <TableHead>{t("admin.billing.prices.note")}</TableHead>
                        {write ? (
                          <TableHead className="w-28 text-right">
                            <span className="sr-only">{t("common.actions")}</span>
                          </TableHead>
                        ) : null}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {versions.map((v) => {
                        const phase = priceVersionPhase(v, today);
                        return (
                          <TableRow
                            key={v.id}
                            data-phase={phase}
                            className={phase === "current" ? "bg-success/10" : undefined}
                          >
                            <TableCell className="tabular-nums">
                              <span className="flex flex-wrap items-center gap-2">
                                {formatCivilDate(v.effectiveFrom, locale)}
                                <Badge
                                  variant={
                                    phase === "current"
                                      ? "success"
                                      : phase === "upcoming"
                                        ? "info"
                                        : "secondary"
                                  }
                                >
                                  {t(`admin.billing.prices.${phase}`)}
                                </Badge>
                              </span>
                            </TableCell>
                            <TableCell className="text-right">
                              <Money value={v.monthlyPrice} />
                            </TableCell>
                            <TableCell className="text-right">
                              <Money value={v.annualPrice} />
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {formatNumber(v.includedEmployees, locale)}
                            </TableCell>
                            <TableCell className="text-right">
                              <Money value={v.perEmployeePrice} />
                            </TableCell>
                            <TableCell className="text-text-muted max-w-48 whitespace-normal">
                              {v.note || "—"}
                            </TableCell>
                            {write ? (
                              <TableCell className="text-right">
                                {phase === "upcoming" ? (
                                  <>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      aria-label={t("common.editItem", {
                                        name: formatCivilDate(v.effectiveFrom, locale),
                                      })}
                                      onClick={() => setDialog({ plan, version: v })}
                                    >
                                      <PencilIcon aria-hidden />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      aria-label={t("common.deleteItem", {
                                        name: formatCivilDate(v.effectiveFrom, locale),
                                      })}
                                      onClick={() => setDeleting(v)}
                                    >
                                      <Trash2Icon aria-hidden />
                                    </Button>
                                  </>
                                ) : (
                                  <span className="text-caption text-text-muted">
                                    {t("admin.billing.prices.locked")}
                                  </span>
                                )}
                              </TableCell>
                            ) : null}
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          );
        })
      )}
      <PriceVersionDialog
        open={dialog !== null}
        onOpenChange={(o) => !o && setDialog(null)}
        planId={dialog?.plan.id ?? ""}
        planName={dialog?.plan.name ?? ""}
        version={dialog?.version ?? null}
        onSaved={reload}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t("admin.billing.prices.deleteTitle")}
        description={t("admin.billing.prices.deleteBody")}
        confirmLabel={t("common.delete")}
        destructive
        onConfirm={doDelete}
      />
    </>
  );
}
