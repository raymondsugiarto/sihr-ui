"use client";

import * as React from "react";
import { AlertTriangleIcon, ShieldCheckIcon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import type { StatutorySettingsOutput } from "@hr/api/merchant";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { ConfirmDialog } from "@hr/ui/components/confirm-dialog";
import { Label } from "@hr/ui/components/label";
import { Switch } from "@hr/ui/components/switch";
import { Textarea } from "@hr/ui/components/textarea";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";
import { settingsPayload, settingsToValues } from "@/lib/statutory";

interface OverviewTabProps {
  settings: StatutorySettingsOutput;
  canEdit: boolean;
  onSettings: (s: StatutorySettingsOutput) => void;
  /** Reloads the settings (the unconfirmed flag changes after a confirmation). */
  onRefresh: () => void;
}

/** The warning shown while any rule is unconfirmed: defaults come from third-party summaries. */
export function NotAdviceBanner() {
  const { t } = useI18n();
  return (
    <div
      role="alert"
      className="border-warning bg-warning/20 flex items-start gap-3 rounded-lg border-2 p-4"
    >
      <AlertTriangleIcon aria-hidden className="text-warning mt-0.5 size-6 shrink-0" />
      <div className="space-y-1">
        <p className="text-body-lg font-semibold">{t("payroll.statutory.banner.title")}</p>
        <p className="text-small">{t("payroll.statutory.banner.body")}</p>
      </div>
    </div>
  );
}

/** Enabled switch, the "not tax advice" banner and the confirmation that rules were verified. */
export function OverviewTab({ settings, canEdit, onSettings, onRefresh }: OverviewTabProps) {
  const { t } = useI18n();
  const fmt = useFormat();
  const [saving, setSaving] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);
  const [note, setNote] = React.useState("");

  async function toggle(enabled: boolean) {
    setSaving(true);
    try {
      const out = await api.payroll.updateStatutorySettings(
        settingsPayload({ ...settingsToValues(settings), statutoryEnabled: enabled }),
      );
      onSettings(out);
      toast.success(t(enabled ? "payroll.statutory.enabledOn" : "payroll.statutory.enabledOff"));
    } catch (err) {
      toast.error(errorMessage(err, t("payroll.statutory.settings.saveFailed")));
    } finally {
      setSaving(false);
    }
  }

  async function confirm() {
    try {
      await api.payroll.confirmStatutory(note.trim() || undefined);
      toast.success(t("payroll.statutory.confirm.done"));
      setNote("");
      onRefresh();
    } catch (err) {
      toast.error(errorMessage(err, t("payroll.statutory.confirm.failed")));
      throw err;
    }
  }

  return (
    <div className="space-y-4">
      {settings.rulesNeedVerification ? <NotAdviceBanner /> : null}

      <Card>
        <CardHeader>
          <CardTitle>{t("payroll.statutory.enabled.title")}</CardTitle>
          <CardDescription>{t("payroll.statutory.enabled.description")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <Switch
              id="statutory-enabled"
              checked={settings.statutoryEnabled}
              disabled={!canEdit || saving}
              onCheckedChange={(v) => void toggle(v)}
            />
            <Label htmlFor="statutory-enabled">{t("payroll.statutory.enabled.label")}</Label>
            <Badge variant={settings.statutoryEnabled ? "success" : "secondary"}>
              {t(settings.statutoryEnabled ? "payroll.statutory.on" : "payroll.statutory.off")}
            </Badge>
          </div>
          {!canEdit ? (
            <p className="text-caption text-text-muted mt-3">{t("payroll.statutory.readOnly")}</p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("payroll.statutory.confirm.title")}</CardTitle>
          <CardDescription>{t("payroll.statutory.confirm.description")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-small" data-testid="last-confirmed">
            {settings.confirmedAt
              ? t("payroll.statutory.confirm.last", {
                  name: settings.confirmedBy,
                  date: fmt.dateTime(settings.confirmedAt),
                })
              : t("payroll.statutory.confirm.never")}
          </p>
          <p className="text-caption text-text-muted">{settings.disclaimer}</p>
          {canEdit && settings.rulesNeedVerification ? (
            <Button onClick={() => setConfirming(true)}>
              <ShieldCheckIcon aria-hidden /> {t("payroll.statutory.confirm.button")}
            </Button>
          ) : null}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t("payroll.statutory.confirm.dialogTitle")}
        description={t("payroll.statutory.confirm.dialogBody")}
        confirmLabel={t("payroll.statutory.confirm.button")}
        onConfirm={confirm}
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor="confirm-note">{t("payroll.statutory.confirm.note")}</Label>
          <Textarea
            id="confirm-note"
            rows={2}
            maxLength={255}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
