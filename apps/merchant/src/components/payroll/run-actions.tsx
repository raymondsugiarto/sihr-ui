"use client";

import * as React from "react";
import {
  BanIcon,
  CalculatorIcon,
  CheckCheckIcon,
  FileSpreadsheetIcon,
  LockIcon,
  RefreshCwIcon,
} from "lucide-react";
import { toast } from "sonner";
import { errorMessage, saveDownload, type ExportFormat } from "@hr/api/core";
import type { RunOutput } from "@hr/api/merchant";
import { formatMonth } from "@hr/core/format";
import { useI18n, type MessageKey } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { ConfirmDialog } from "@hr/ui/components/confirm-dialog";
import { useAuth } from "@/components/auth-provider";
import { ExportButtons } from "@/components/export-buttons";
import { VoidRunDialog } from "@/components/payroll/void-run-dialog";
import { api } from "@/lib/api";
import { canExportRun, runActions, type RunAction } from "@/lib/payroll";
import { approveBlocked } from "@/lib/statutory";

interface RunActionsProps {
  run: RunOutput;
  /** Called with the run the server returned after every successful change. */
  onChanged: (run: RunOutput) => void;
}

/**
 * The buttons of a pay run: only the actions the status and the user's permissions allow.
 * Approve and lock confirm first (irreversible), void asks for a reason.
 */
export function RunActions({ run, onChanged }: RunActionsProps) {
  const { t, locale } = useI18n();
  const { can } = useAuth();
  const [busy, setBusy] = React.useState<RunAction | null>(null);
  const [confirm, setConfirm] = React.useState<"approve" | "lock" | null>(null);
  const [voiding, setVoiding] = React.useState(false);

  const actions = runActions(run.status, can);
  const has = (a: RunAction) => actions.includes(a);
  const period = formatMonth(run.period, locale);

  async function perform(action: RunAction, call: () => Promise<RunOutput>) {
    setBusy(action);
    try {
      onChanged(await call());
      toast.success(t(`payroll.action.done.${action}` as MessageKey));
    } catch (err) {
      toast.error(errorMessage(err, t("payroll.action.failed")));
      throw err;
    } finally {
      setBusy(null);
    }
  }

  async function exportAs(format: ExportFormat) {
    try {
      saveDownload(await api.payroll.exportRun(run.id, format), `payroll-${run.period}.${format}`);
    } catch (err) {
      toast.error(errorMessage(err, t("payroll.export.failed")));
    }
  }

  async function downloadStatutoryReport() {
    try {
      saveDownload(
        await api.payroll.downloadStatutoryReport(run.id),
        `statutory-report-${run.period}.csv`,
      );
    } catch (err) {
      toast.error(errorMessage(err, t("payroll.statutory.report.failed")));
    }
  }

  const blocked = approveBlocked(run);
  const calc = (action: "calculate" | "recalculate") => (
    <Button
      key={action}
      variant={action === "calculate" ? "default" : "outline"}
      disabled={busy !== null}
      onClick={() => void perform(action, () => api.payroll.calculateRun(run.id)).catch(() => {})}
    >
      {action === "calculate" ? (
        <CalculatorIcon aria-hidden />
      ) : (
        <RefreshCwIcon aria-hidden className={busy === action ? "animate-spin" : undefined} />
      )}
      {t(`payroll.action.${action}`)}
    </Button>
  );

  return (
    <>
      {has("calculate") ? calc("calculate") : null}
      {has("recalculate") ? calc("recalculate") : null}
      {has("approve") ? (
        <Button
          disabled={busy !== null || blocked}
          aria-describedby={blocked ? "approve-blocked-hint" : undefined}
          onClick={() => setConfirm("approve")}
        >
          <CheckCheckIcon aria-hidden /> {t("payroll.action.approve")}
        </Button>
      ) : null}
      {has("approve") && blocked ? (
        <p id="approve-blocked-hint" role="status" className="text-caption text-danger basis-full">
          {t("payroll.warning.approveBlocked")}
        </p>
      ) : null}
      {has("lock") ? (
        <Button disabled={busy !== null} onClick={() => setConfirm("lock")}>
          <LockIcon aria-hidden /> {t("payroll.action.lock")}
        </Button>
      ) : null}
      {has("void") ? (
        <Button variant="destructive" disabled={busy !== null} onClick={() => setVoiding(true)}>
          <BanIcon aria-hidden /> {t("payroll.action.void")}
        </Button>
      ) : null}
      {canExportRun(run) ? <ExportButtons onExport={exportAs} /> : null}
      {run.statutoryApplied && canExportRun(run) && can("payroll.read") ? (
        <Button variant="outline" onClick={() => void downloadStatutoryReport()}>
          <FileSpreadsheetIcon aria-hidden /> {t("payroll.statutory.report.download")}
        </Button>
      ) : null}

      <ConfirmDialog
        open={confirm === "approve"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={t("payroll.confirm.approveTitle")}
        description={t("payroll.confirm.approveBody", { period })}
        confirmLabel={t("payroll.action.approve")}
        onConfirm={() => perform("approve", () => api.payroll.approveRun(run.id))}
      />
      <ConfirmDialog
        open={confirm === "lock"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={t("payroll.confirm.lockTitle")}
        description={t("payroll.confirm.lockBody", { period })}
        confirmLabel={t("payroll.action.lock")}
        destructive
        onConfirm={() => perform("lock", () => api.payroll.lockRun(run.id))}
      />
      <VoidRunDialog
        run={run}
        open={voiding}
        onOpenChange={setVoiding}
        onVoided={(r) => {
          onChanged(r);
          toast.success(t("payroll.action.done.void"));
        }}
      />
    </>
  );
}
