"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { useI18n } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { PageHeader } from "@hr/ui/components/page-header";
import { ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@hr/ui/components/tabs";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import { IncomeTaxTab } from "./income-tax-tab";
import { OverviewTab } from "./overview-tab";
import { RatesTab } from "./rates-tab";
import { SettingsTab } from "./settings-tab";
import { TerTab } from "./ter-tab";

/** Statutory payroll: BPJS rates, PPh 21 tables, TER import and the "verified" confirmation. */
export function StatutoryView() {
  const { t } = useI18n();
  const { can } = useAuth();
  const canEdit = can("payroll.approve");
  const load = React.useCallback(
    (signal: AbortSignal) => api.payroll.getStatutorySettings(signal),
    [],
  );
  const { state, reload, setState } = useApiResource(load, t("payroll.statutory.loadFailed"));

  const back = (
    <Button nativeButton={false} variant="ghost" size="sm" render={<Link href="/payroll" />}>
      <ArrowLeftIcon aria-hidden /> {t("payroll.statutory.back")}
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
        <ErrorState message={state.message} onRetry={reload} />
      </>
    );

  const settings = state.data;
  return (
    <>
      <div>{back}</div>
      <PageHeader
        title={t("payroll.statutory.title")}
        description={t("payroll.statutory.description")}
      />
      <Tabs defaultValue="overview" className="gap-4">
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="overview">{t("payroll.statutory.tab.overview")}</TabsTrigger>
          <TabsTrigger value="settings">{t("payroll.statutory.tab.settings")}</TabsTrigger>
          <TabsTrigger value="rates">{t("payroll.statutory.tab.rates")}</TabsTrigger>
          <TabsTrigger value="tax">{t("payroll.statutory.tab.tax")}</TabsTrigger>
          <TabsTrigger value="ter">{t("payroll.statutory.tab.ter")}</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">
          <OverviewTab
            settings={settings}
            canEdit={canEdit}
            onSettings={(s) => setState({ kind: "ok", data: s })}
            onRefresh={reload}
          />
        </TabsContent>
        <TabsContent value="settings">
          <SettingsTab
            settings={settings}
            canEdit={canEdit}
            onSettings={(s) => setState({ kind: "ok", data: s })}
          />
        </TabsContent>
        <TabsContent value="rates">
          <RatesTab canEdit={canEdit} onChanged={reload} />
        </TabsContent>
        <TabsContent value="tax">
          <IncomeTaxTab canEdit={canEdit} onChanged={reload} />
        </TabsContent>
        <TabsContent value="ter">
          <TerTab canEdit={canEdit} onChanged={reload} />
        </TabsContent>
      </Tabs>
    </>
  );
}
