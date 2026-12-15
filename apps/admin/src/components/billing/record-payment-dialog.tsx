"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { PAYMENT_METHODS, type InvoiceOutput } from "@hr/api/core";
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
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { Textarea } from "@hr/ui/components/textarea";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { api } from "@/lib/api";
import { localInputToInstant, paymentSchema, toLocalInput } from "@/lib/billing";

interface RecordPaymentDialogProps {
  invoice: InvoiceOutput;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (invoice: InvoiceOutput) => void;
}

interface Values {
  amount: number;
  paidAt: string;
  method: (typeof PAYMENT_METHODS)[number];
  reference: string;
  note: string;
}

/** Confirms a manual payment. The amount defaults to the balance and may not exceed it. */
export function RecordPaymentDialog({
  invoice,
  open,
  onOpenChange,
  onSaved,
}: RecordPaymentDialogProps) {
  const { t, locale } = useI18n();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const balance = formatMoney(invoice.balance, locale);
  const schema = React.useMemo(
    () =>
      paymentSchema(invoice.balance, {
        amountMin: t("admin.billing.payment.amountMin"),
        amountMax: t("admin.billing.payment.amountMax", { balance }),
        paidAt: t("admin.billing.payment.paidAtRequired"),
      }),
    [invoice.balance, balance, t],
  );
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  React.useEffect(() => {
    if (!open) return;
    reset({
      amount: invoice.balance,
      paidAt: toLocalInput(),
      method: "bank_transfer",
      reference: "",
      note: "",
    });
    setServerError(null);
  }, [open, invoice.balance, reset]);

  async function onSubmit(v: Values) {
    setServerError(null);
    try {
      const out = await api.billing.invoices.recordPayment(invoice.id, {
        amount: v.amount,
        paidAt: localInputToInstant(v.paidAt),
        method: v.method,
        reference: v.reference,
        note: v.note,
      });
      toast.success(t("admin.billing.payment.recorded"));
      onOpenChange(false);
      onSaved(out);
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["amount", "paidAt", "method", "reference", "note"],
          fallback: t("admin.billing.payment.saveFailed"),
        }),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("admin.billing.payment.title")}</DialogTitle>
          <DialogDescription>{t("admin.billing.payment.description")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="pay-amount"
            label={t("admin.billing.payment.amount")}
            error={errors.amount?.message}
            hint={t("admin.billing.payment.amountHint", { balance })}
            required
          >
            <Input
              type="number"
              min={1}
              step={1}
              {...register("amount", { valueAsNumber: true })}
            />
          </FormField>
          <FormField
            id="pay-paid-at"
            label={t("admin.billing.payment.paidAt")}
            error={errors.paidAt?.message}
            required
          >
            <Input type="datetime-local" {...register("paidAt")} />
          </FormField>
          <FormField
            id="pay-method"
            label={t("admin.billing.payment.method")}
            error={errors.method?.message}
            required
          >
            <NativeSelect className="w-full" {...register("method")}>
              {PAYMENT_METHODS.map((m) => (
                <NativeSelectOption key={m} value={m}>
                  {t(`billing.method.${m}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            id="pay-reference"
            label={t("admin.billing.payment.reference")}
            error={errors.reference?.message}
          >
            <Input maxLength={100} autoComplete="off" {...register("reference")} />
          </FormField>
          <FormField
            id="pay-note"
            label={t("admin.billing.payment.note")}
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
              {t("admin.billing.detail.recordPayment")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
