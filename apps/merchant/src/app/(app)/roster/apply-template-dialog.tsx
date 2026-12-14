"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import type { ChangeOutput, ShiftOutput, TemplateOutput } from "@hr/api/merchant";
import { diffDays, isCivilDate } from "@hr/core/dates";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Checkbox } from "@hr/ui/components/checkbox";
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
import { Label } from "@hr/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { loadAllPages } from "@hr/ui/hooks/use-api";
import { ColorDot } from "@/components/roster/shift-chip";
import { api } from "@/lib/api";
import { MAX_RANGE_DAYS } from "@/lib/roster";

interface ApplyTemplateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employeeIds: string[];
  defaultRange: { startDate: string; endDate: string };
  shifts: ShiftOutput[];
  onDone: (res: ChangeOutput) => void;
}

/** FR-4.2 recurring pattern: apply a template cycle to selected employees from an anchor date. */
export function ApplyTemplateDialog({
  open,
  onOpenChange,
  employeeIds,
  defaultRange,
  shifts,
  onDone,
}: ApplyTemplateDialogProps) {
  const t = useT();
  const [templates, setTemplates] = React.useState<TemplateOutput[] | null>(null);
  const [templateId, setTemplateId] = React.useState("");
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const [anchorDate, setAnchorDate] = React.useState("");
  const [overwrite, setOverwrite] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setStartDate(defaultRange.startDate);
    setEndDate(defaultRange.endDate);
    setAnchorDate("");
    setOverwrite(false);
    setError(null);
    loadAllPages((page) => api.rosterTemplates.list({ page, pageSize: 100 }))
      .then((list) => {
        setTemplates(list);
        setTemplateId((id) => id || list[0]?.id || "");
      })
      .catch((err: unknown) => setError(errorMessage(err, t("templates.loadFailed"))));
  }, [open, defaultRange.startDate, defaultRange.endDate, t]);

  const template = templates?.find((x) => x.id === templateId);
  const shiftOf = (id: string | null) => shifts.find((s) => s.id === id);

  async function apply() {
    if (!templateId || !isCivilDate(startDate) || !isCivilDate(endDate) || endDate < startDate) {
      setError(t("roster.invalidRange"));
      return;
    }
    if (diffDays(startDate, endDate) + 1 > MAX_RANGE_DAYS) {
      setError(t("roster.rangeTooLong", { max: MAX_RANGE_DAYS }));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await api.rosterTemplates.apply(templateId, {
        employeeIds,
        startDate,
        endDate,
        anchorDate: anchorDate || undefined,
        overwrite,
      });
      toast.success(
        t("roster.bulkDone", { created: res.created, updated: res.updated, skipped: res.skipped }),
      );
      onDone(res);
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err, t("roster.saveFailed")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("roster.applyTemplate")}</DialogTitle>
          <DialogDescription>
            {t("roster.bulkDescription", { count: employeeIds.length })}
          </DialogDescription>
        </DialogHeader>
        {templates && templates.length === 0 ? (
          <p className="text-body">
            {t("templates.none")}{" "}
            <Link
              href="/roster/templates"
              className="text-primary underline-offset-4 hover:underline"
            >
              {t("nav.templates")}
            </Link>
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            <FormField id="tpl" label={t("roster.template")} required>
              <NativeSelect
                className="w-full"
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
              >
                {(templates ?? []).map((tp) => (
                  <NativeSelectOption key={tp.id} value={tp.id}>
                    {tp.name} ({t("templates.cycleOf", { days: tp.cycleDays })})
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            {template ? (
              <div className="flex flex-wrap gap-1" aria-label={t("templates.preview")}>
                {Array.from({ length: template.cycleDays }, (_, i) => {
                  const d = template.days.find((x) => x.dayIndex === i);
                  const s = d?.type === "shift" ? shiftOf(d.shiftId) : undefined;
                  return (
                    <span
                      key={i}
                      className="text-caption inline-flex min-w-12 items-center gap-1 rounded border px-1.5 py-1"
                    >
                      <span className="text-text-muted">{i + 1}</span>
                      {s ? (
                        <>
                          <ColorDot color={s.color} /> {s.code}
                        </>
                      ) : d?.type === "day_off" ? (
                        t("roster.offShort")
                      ) : (
                        "—"
                      )}
                    </span>
                  );
                })}
              </div>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField id="tpl-start" label={t("common.from")} required>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </FormField>
              <FormField id="tpl-end" label={t("common.to")} required>
                <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </FormField>
              <FormField
                id="tpl-anchor"
                label={t("roster.anchorDate")}
                hint={t("roster.anchorHint")}
              >
                <Input
                  type="date"
                  value={anchorDate}
                  onChange={(e) => setAnchorDate(e.target.value)}
                />
              </FormField>
            </div>
            <Label className="flex min-h-10 items-center gap-2">
              <Checkbox checked={overwrite} onCheckedChange={(c) => setOverwrite(c === true)} />
              {t("roster.overwrite")}
            </Label>
          </div>
        )}
        <FieldError role="alert">{error}</FieldError>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button onClick={apply} disabled={busy || !templateId || employeeIds.length === 0}>
            {busy ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
            {t("roster.apply")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
