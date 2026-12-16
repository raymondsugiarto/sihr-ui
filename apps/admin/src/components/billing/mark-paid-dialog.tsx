"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import type { InvoiceOutput } from "@hr/api/core";
import { formatMoney } from "@hr/core/format";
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
import { FormField } from "@hr/ui/components/form-field";
import { Input } from "@hr/ui/components/input";
import { Textarea } from "@hr/ui/components/textarea";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { api } from "@/lib/api";
import { markPaidSchema, todayLocal, type MarkPaidValues } from "@/lib/billing";

interface MarkPaidDialogProps {
  invoice: InvoiceOutput;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (invoice: InvoiceOutput) => void;
}

/** Marks the whole balance paid on a date, with a note (Enterprise and other offline payments). */
export function MarkPaidDialog({ invoice, open, onOpenChange, onSaved }: MarkPaidDialogProps) {
  const { t, locale } = useI18n();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const today = todayLocal();
  const schema = React.useMemo(
    () => markPaidSchema(today, t("admin.billing.payment.paidAtRequired")),
    [today, t],
  );
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<MarkPaidValues>({ resolver: zodResolver(schema) });

  React.useEffect(() => {
    if (!open) return;
    reset({ paidDate: today, reference: "", note: "" });
    setServerError(null);
  }, [open, today, reset]);

  async function onSubmit(v: MarkPaidValues) {
    setServerError(null);
    try {
      const out = await api.billing.invoices.markPaid(invoice.id, {
        paidDate: v.paidDate,
        method: "bank_transfer",
        reference: v.reference,
        note: v.note,
      });
      toast.success(t("billing.markPaid.success"));
      onOpenChange(false);
      onSaved(out);
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["paidDate", "reference", "note"],
          fallback: t("admin.billing.payment.saveFailed"),
        }),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("billing.markPaid.title", { number: invoice.number })}</DialogTitle>
          <DialogDescription>
            {t("billing.markPaid.description", {
              amount: formatMoney(invoice.balance, locale),
            })}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="mark-paid-date"
            label={t("billing.markPaid.paidDate")}
            error={errors.paidDate?.message}
            required
          >
            <Input type="date" max={today} {...register("paidDate")} />
          </FormField>
          <FormField
            id="mark-paid-reference"
            label={t("billing.markPaid.reference")}
            error={errors.reference?.message}
          >
            <Input maxLength={100} autoComplete="off" {...register("reference")} />
          </FormField>
          <FormField
            id="mark-paid-note"
            label={t("billing.markPaid.note")}
            error={errors.note?.message}
            className="sm:col-span-2"
          >
            <Textarea rows={2} maxLength={500} {...register("note")} />
          </FormField>
          <FieldError role="alert" className="sm:col-span-2">
            {serverError}
          </FieldError>
          <DialogFooter className="sm:col-span-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
              {t("billing.markPaid.action")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
