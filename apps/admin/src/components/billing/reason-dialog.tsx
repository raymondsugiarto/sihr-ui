"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { errorMessage } from "@hr/api/core";
import { useT } from "@hr/core/i18n";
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
import { FormField } from "@hr/ui/components/form-field";
import { Textarea } from "@hr/ui/components/textarea";

interface ReasonDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description: React.ReactNode;
  confirmLabel: string;
  /** Runs with the trimmed reason; a throw keeps the dialog open and shows the message. */
  onSubmit: (reason: string) => Promise<void>;
}

/** A destructive confirmation that needs a 3 to 500 character reason (void invoice, reverse payment). */
export function ReasonDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onSubmit,
}: ReasonDialogProps) {
  const t = useT();
  const [reason, setReason] = React.useState("");
  const [fieldError, setFieldError] = React.useState<string | undefined>();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setReason("");
    setFieldError(undefined);
    setServerError(null);
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < 3 || trimmed.length > 500) {
      setFieldError(t("admin.billing.detail.reasonInvalid"));
      return;
    }
    setFieldError(undefined);
    setServerError(null);
    setBusy(true);
    try {
      await onSubmit(trimmed);
      onOpenChange(false);
    } catch (err) {
      setServerError(errorMessage(err, t("admin.billing.detail.actionFailed")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="grid gap-4">
          <FormField
            id="reason"
            label={t("admin.billing.detail.reason")}
            error={fieldError}
            required
          >
            <Textarea
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </FormField>
          <FieldError role="alert">{serverError}</FieldError>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={busy}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" variant="destructive" disabled={busy}>
              {busy ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
              {confirmLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
