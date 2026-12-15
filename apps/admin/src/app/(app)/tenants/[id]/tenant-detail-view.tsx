"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import {
  TENANT_TRANSITIONS,
  type ChangeTenantStatusInput,
  type PlanOutput,
  type PlatformTenantOutput,
} from "@hr/api/platform";
import { formatNumber } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { ConfirmDialog } from "@hr/ui/components/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@hr/ui/components/dialog";
import { FieldError } from "@hr/ui/components/field-error";
import { FormField } from "@hr/ui/components/form-field";
import { Input } from "@hr/ui/components/input";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { PageHeader } from "@hr/ui/components/page-header";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { Textarea } from "@hr/ui/components/textarea";
import { loadAllPages, useApiResource } from "@hr/ui/hooks/use-api";
import { useAuth } from "@/components/auth-provider";
import { TenantStatusBadge } from "@/components/tenant-status-badge";
import { api } from "@/lib/api";
import { formatInstant } from "@/lib/format";
import { TenantSubscriptionCard } from "./tenant-subscription-card";

type Target = ChangeTenantStatusInput["status"];

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4">
      <dt className="text-small text-text-muted">{label}</dt>
      <dd className="text-body sm:text-right">{children || "—"}</dd>
    </div>
  );
}

function AssignPlanDialog({
  tenant,
  open,
  onOpenChange,
  onSaved,
}: {
  tenant: PlatformTenantOutput;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSaved: (t: PlatformTenantOutput) => void;
}) {
  const { t } = useI18n();
  const [plans, setPlans] = React.useState<PlanOutput[]>([]);
  const [planId, setPlanId] = React.useState("");
  const [cap, setCap] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setPlanId(tenant.planId ?? "");
    setCap("");
    setError(null);
    loadAllPages((page) => api.plans.list({ page, pageSize: 100 }))
      .then(setPlans)
      .catch((err: unknown) => setError(errorMessage(err, t("admin.plans.loadFailed"))));
  }, [open, tenant.planId, t]);

  async function save() {
    const max = cap.trim() === "" ? undefined : Number(cap);
    if (!planId || (max !== undefined && (!Number.isInteger(max) || max < 1))) {
      setError(t("common.actionFailed"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      onSaved(await api.tenants.assignPlan(tenant.id, { planId, maxEmployees: max }));
      toast.success(t("admin.tenants.planAssigned"));
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err, t("common.actionFailed")));
    } finally {
      setBusy(false);
    }
  }

  const selected = plans.find((p) => p.id === planId);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("admin.tenants.assignPlan")}</DialogTitle>
          <DialogDescription>{t("admin.tenants.assignPlanDescription")}</DialogDescription>
        </DialogHeader>
        <FormField id="plan" label={t("admin.tenants.plan")} required>
          <NativeSelect
            className="w-full"
            value={planId}
            onChange={(e) => setPlanId(e.target.value)}
          >
            <NativeSelectOption value="">—</NativeSelectOption>
            {plans.map((p) => (
              <NativeSelectOption
                key={p.id}
                value={p.id}
                disabled={!p.isActive && p.id !== tenant.planId}
              >
                {p.name} · {p.maxEmployees}
                {!p.isActive ? ` (${t("common.inactive")})` : ""}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </FormField>
        <FormField
          id="cap"
          label={t("admin.tenants.capOverride")}
          hint={selected ? `${t("admin.plans.maxEmployees")}: ${selected.maxEmployees}` : undefined}
        >
          <Input type="number" min={1} value={cap} onChange={(e) => setCap(e.target.value)} />
        </FormField>
        <FieldError role="alert">{error}</FieldError>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button onClick={save} disabled={busy || !planId}>
            {busy ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
            {t("common.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Tenant lifecycle + plan. Usage counts only — never employee personal data (PRD 3.8). */
export function TenantDetailView() {
  const { t, locale } = useI18n();
  const { can } = useAuth();
  const { id } = useParams<{ id: string }>();
  const load = React.useCallback((signal: AbortSignal) => api.tenants.get(id, signal), [id]);
  const { state, reload, setState } = useApiResource(load, t("admin.tenants.loadFailed"));
  const [target, setTarget] = React.useState<Target | null>(null);
  const [reason, setReason] = React.useState("");
  const [planOpen, setPlanOpen] = React.useState(false);

  if (state.kind === "loading") return <LoadingState rows={8} />;
  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;
  if (state.kind === "notFound") return <EmptyState title={t("admin.tenants.notFound")} />;
  if (state.kind === "error") return <ErrorState message={state.message} onRetry={reload} />;
  const tn = state.data;
  const transitions = TENANT_TRANSITIONS[tn.status];

  async function changeStatus() {
    if (!target) return;
    try {
      const out = await api.tenants.changeStatus(tn.id, {
        status: target,
        reason: reason.trim() || undefined,
      });
      setState({ kind: "ok", data: out });
      toast.success(t("admin.tenants.statusChanged", { status: t(`tenantStatus.${target}`) }));
    } catch (err) {
      toast.error(errorMessage(err, t("common.actionFailed")));
      throw err;
    }
  }

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {tn.name} <span className="text-h3 text-text-muted font-mono">{tn.code}</span>{" "}
            <TenantStatusBadge status={tn.status} />
          </span>
        }
        description={t("admin.privacyNote")}
        actions={
          <Button nativeButton={false} variant="outline" render={<Link href="/tenants" />}>
            {t("common.back")}
          </Button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("admin.tenants.lifecycle")}</CardTitle>
            <CardDescription>
              {tn.statusReason ? `${t("admin.tenants.statusReason")}: ${tn.statusReason}` : null}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="space-y-3">
              <Row label={t("admin.tenants.created")}>{formatInstant(tn.createdAt, locale)}</Row>
              <Row label={t("admin.tenants.trialEndsAt")}>
                {tn.trialEndsAt ? formatInstant(tn.trialEndsAt, locale) : ""}
              </Row>
              <Row label={t("admin.tenants.activatedAt")}>
                {tn.activatedAt ? formatInstant(tn.activatedAt, locale) : ""}
              </Row>
              <Row label={t("admin.tenants.suspendedAt")}>
                {tn.suspendedAt ? formatInstant(tn.suspendedAt, locale) : ""}
              </Row>
              <Row label={t("admin.tenants.terminatedAt")}>
                {tn.terminatedAt ? formatInstant(tn.terminatedAt, locale) : ""}
              </Row>
            </dl>
            {can("tenant.status") ? (
              transitions.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {transitions.map((s) => (
                    <Button
                      key={s}
                      variant={s === "active" ? "default" : "destructive"}
                      onClick={() => {
                        setReason("");
                        setTarget(s);
                      }}
                    >
                      {t("admin.tenants.statusTo", { status: t(`tenantStatus.${s}`) })}
                    </Button>
                  ))}
                </div>
              ) : (
                <p className="text-small text-text-muted">{t("admin.tenants.noTransitions")}</p>
              )
            ) : null}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t("admin.tenants.usage")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="space-y-3">
              <Row label={t("admin.tenants.plan")}>{tn.planCode || t("company.noPlan")}</Row>
              <Row label={t("admin.tenants.employees")}>
                <span className="tabular-nums">
                  {formatNumber(tn.employeeCount, locale)} / {formatNumber(tn.maxEmployees, locale)}
                </span>
              </Row>
              <Row label={t("admin.tenants.contact")}>
                {[tn.email, tn.phone].filter(Boolean).join(" · ")}
              </Row>
              <Row label={t("company.industry")}>{tn.industry}</Row>
            </dl>
            {can("tenant.plan") && tn.status !== "terminated" ? (
              <Button variant="outline" onClick={() => setPlanOpen(true)}>
                {t("admin.tenants.assignPlan")}
              </Button>
            ) : null}
          </CardContent>
        </Card>
        <TenantSubscriptionCard tenant={tn} />
      </div>

      <ConfirmDialog
        open={target !== null}
        onOpenChange={(o) => !o && setTarget(null)}
        title={
          target
            ? t("admin.tenants.statusTitle", { name: tn.name, status: t(`tenantStatus.${target}`) })
            : ""
        }
        description={target ? t(`admin.tenants.statusBody.${target}`) : ""}
        destructive={target !== "active"}
        confirmLabel={
          target ? t("admin.tenants.statusTo", { status: t(`tenantStatus.${target}`) }) : undefined
        }
        onConfirm={changeStatus}
      >
        <FormField id="status-reason" label={t("admin.tenants.statusReason")}>
          <Textarea
            rows={2}
            maxLength={2000}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </FormField>
      </ConfirmDialog>
      <AssignPlanDialog
        tenant={tn}
        open={planOpen}
        onOpenChange={setPlanOpen}
        onSaved={(out) => setState({ kind: "ok", data: out })}
      />
    </>
  );
}
