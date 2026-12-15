"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import type { RunOutput } from "@hr/api/merchant";
import { formatMonth } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@hr/ui/components/dialog";
import { FormField } from "@hr/ui/components/form-field";
import { Input } from "@hr/ui/components/input";
import { ApiError, errorMessage } from "@hr/api/core";
import { api } from "@/lib/api";
import { periodOf, validatePeriod } from "@/lib/payroll";

interface CreateRunDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Tenant-local today ("YYYY-MM-DD"): months after it cannot be paid. */
  today: string;
  onCreated: (run: RunOutput) => void;
}

/** Starts a draft pay run for a month (the current one or a past one). */
export function CreateRunDialog({ open, onOpenChange, today, onCreated }: CreateRunDialogProps) {
  const { t, locale } = useI18n();
  const [period, setPeriod] = React.useState(periodOf(today));
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setPeriod(periodOf(today));
    setError(null);
  }, [open, today]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = validatePeriod(period, today);
    if (problem) {
      setError(t(problem === "future" ? "payroll.create.future" : "payroll.create.required"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const run = await api.payroll.createRun(period);
      toast.success(t("payroll.create.created", { period: formatMonth(period, locale) }));
      onOpenChange(false);
      onCreated(run);
    } catch (err) {
      // 409: a run for this month already exists; 422: the month is refused. Both carry a message.
      setError(
        err instanceof ApiError && (err.status === 409 || err.status === 422)
          ? err.message
          : errorMessage(err, t("payroll.create.failed")),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("payroll.create.title")}</DialogTitle>
          <DialogDescription>{t("payroll.create.description")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4">
          <FormField
            id="run-period"
            label={t("payroll.create.period")}
            error={error ?? undefined}
            required
          >
            <Input
              type="month"
              value={period}
              max={periodOf(today)}
              onChange={(e) => setPeriod(e.target.value)}
            />
          </FormField>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={busy}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
              {t("payroll.create.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
