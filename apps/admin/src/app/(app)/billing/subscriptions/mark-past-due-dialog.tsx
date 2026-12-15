"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import type { MarkPastDueOutput } from "@hr/api/platform";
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
import { FieldError } from "@hr/ui/components/field-error";
import { api } from "@/lib/api";

interface MarkPastDueDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}

/** Dry run first: shows how many subscriptions would change, then marks them on confirmation. */
export function MarkPastDueDialog({ open, onOpenChange, onDone }: MarkPastDueDialogProps) {
  const { t } = useI18n();
  const [preview, setPreview] = React.useState<MarkPastDueOutput | null>(null);
  const [busy, setBusy] = React.useState<"preview" | "mark" | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setPreview(null);
    setError(null);
  }, [open]);

  async function run(dryRun: boolean) {
    setBusy(dryRun ? "preview" : "mark");
    setError(null);
    try {
      const out = await api.billing.subscriptions.markPastDue(dryRun);
      if (dryRun) setPreview(out);
      else {
        toast.success(t("admin.billing.subs.markDone", { count: out.marked }));
        onOpenChange(false);
        onDone();
      }
    } catch (err) {
      setError(errorMessage(err, t("admin.billing.subs.markFailed")));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => busy === null && onOpenChange(o)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("admin.billing.subs.markTitle")}</DialogTitle>
          <DialogDescription>{t("admin.billing.subs.markDescription")}</DialogDescription>
        </DialogHeader>
        {preview ? (
          <p className="text-body font-medium" aria-live="polite">
            {preview.marked > 0
              ? t("admin.billing.subs.markPreviewResult", { count: preview.marked })
              : t("admin.billing.subs.markNone")}
          </p>
        ) : null}
        <FieldError role="alert">{error}</FieldError>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy !== null}>
            {t("common.cancel")}
          </Button>
          <Button variant="outline" onClick={() => void run(true)} disabled={busy !== null}>
            {busy === "preview" ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
            {t("admin.billing.subs.markPreview")}
          </Button>
          <Button
            onClick={() => void run(false)}
            disabled={!preview || preview.marked === 0 || busy !== null}
          >
            {busy === "mark" ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
            {t("admin.billing.subs.markConfirm", { count: preview?.marked ?? 0 })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
