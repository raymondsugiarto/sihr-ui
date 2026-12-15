"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import type { BankAccountOutput } from "@hr/api/merchant";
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
import { Input } from "@hr/ui/components/input";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { api } from "@/lib/api";
import { bankAccountSchema, normalizeAccountNumber, type BankAccountValues } from "@/lib/payroll";

interface BankAccountDialogProps {
  employeeId: string;
  /** Prefills the form; the full account number is only ever shown here. */
  account: BankAccountOutput;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (account: BankAccountOutput) => void;
}

function defaults(account: BankAccountOutput): BankAccountValues {
  return {
    bankName: account.bankName,
    bankCode: account.bankCode,
    accountNumber: account.accountNumber,
    accountHolder: account.accountHolder,
  };
}

/** Sets or corrects the bank account an employee's salary is transferred to. */
export function BankAccountDialog({
  employeeId,
  account,
  open,
  onOpenChange,
  onSaved,
}: BankAccountDialogProps) {
  const t = useT();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BankAccountValues>({
    resolver: zodResolver(bankAccountSchema),
    defaultValues: defaults(account),
  });

  React.useEffect(() => {
    if (!open) return;
    reset(defaults(account));
    setServerError(null);
  }, [open, account, reset]);

  async function onSubmit(values: BankAccountValues) {
    setServerError(null);
    try {
      const out = await api.payroll.setBankAccount(employeeId, {
        bankName: values.bankName,
        bankCode: values.bankCode,
        accountNumber: normalizeAccountNumber(values.accountNumber),
        accountHolder: values.accountHolder,
      });
      toast.success(t("payroll.bank.saved"));
      onOpenChange(false);
      onSaved(out);
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["bankName", "bankCode", "accountNumber", "accountHolder"],
          fallback: t("payroll.bank.saveFailed"),
        }),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("payroll.bank.dialogTitle")}</DialogTitle>
          <DialogDescription>{t("payroll.bank.dialogDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <FormField
            id="bank-name"
            label={t("payroll.bank.bankName")}
            error={errors.bankName?.message}
            required
          >
            <Input maxLength={100} autoComplete="off" {...register("bankName")} />
          </FormField>
          <FormField
            id="bank-code"
            label={t("payroll.bank.bankCode")}
            hint={t("payroll.bank.bankCodeHint")}
            error={errors.bankCode?.message}
          >
            <Input maxLength={20} autoComplete="off" {...register("bankCode")} />
          </FormField>
          <FormField
            id="bank-number"
            label={t("payroll.bank.accountNumber")}
            hint={t("payroll.bank.accountNumberHint")}
            error={errors.accountNumber?.message}
            required
          >
            <Input inputMode="numeric" autoComplete="off" {...register("accountNumber")} />
          </FormField>
          <FormField
            id="bank-holder"
            label={t("payroll.bank.accountHolder")}
            error={errors.accountHolder?.message}
            required
          >
            <Input maxLength={150} autoComplete="off" {...register("accountHolder")} />
          </FormField>
          <FieldError role="alert">{serverError}</FieldError>
          <DialogFooter>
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
              {t("common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
