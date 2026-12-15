"use client";

import * as React from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, PlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import type { InvoiceOutput } from "@hr/api/core";
import { useI18n } from "@hr/core/i18n";
import { Money } from "@hr/ui/components/billing/invoice-parts";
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
import type { SelectOption } from "@hr/ui/components/search-select";
import { Textarea } from "@hr/ui/components/textarea";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { api } from "@/lib/api";
import { manualInvoiceSchema, sumLines, type ManualInvoiceValues } from "@/lib/billing";
import { TenantSelect } from "./tenant-select";

const EMPTY_LINE = { description: "", quantity: 1, unitPrice: 0 };

interface ManualInvoiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** A draft to edit; null creates a new manual draft. */
  invoice: InvoiceOutput | null;
  onSaved: (invoice: InvoiceOutput) => void;
}

function defaultsFor(invoice: InvoiceOutput | null): ManualInvoiceValues {
  if (!invoice) {
    return {
      tenantId: "",
      periodStart: "",
      periodEnd: "",
      dueDate: "",
      taxPercent: Number.NaN,
      notes: "",
      lines: [{ ...EMPTY_LINE }],
    };
  }
  return {
    tenantId: invoice.tenantId,
    periodStart: invoice.periodStart ?? "",
    periodEnd: invoice.periodEnd ?? "",
    dueDate: invoice.dueDate ?? "",
    taxPercent: invoice.taxPercent,
    notes: invoice.notes,
    lines: invoice.lines.map((l) => ({
      description: l.description,
      quantity: l.quantity,
      unitPrice: l.unitPrice,
    })),
  };
}

/** Create a manual draft, or edit an existing one (the lines are replaced). Totals update live. */
export function ManualInvoiceDialog({
  open,
  onOpenChange,
  invoice,
  onSaved,
}: ManualInvoiceDialogProps) {
  const { t } = useI18n();
  const editing = invoice !== null;
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [tenant, setTenant] = React.useState<SelectOption | null>(null);
  /** Default tax percent from the billing settings (0 when tax is off). */
  const [defaultTax, setDefaultTax] = React.useState(0);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ManualInvoiceValues>({
    resolver: zodResolver(manualInvoiceSchema),
    defaultValues: defaultsFor(null),
  });
  const { fields, append, remove } = useFieldArray({ control, name: "lines" });
  const lines = useWatch({ control, name: "lines" });
  const taxField = useWatch({ control, name: "taxPercent" });

  React.useEffect(() => {
    if (!open) return;
    reset(defaultsFor(invoice));
    setTenant(invoice ? { value: invoice.tenantId, label: invoice.companyName } : null);
    setServerError(null);
  }, [open, invoice, reset]);

  React.useEffect(() => {
    if (!open || editing) return;
    const ctrl = new AbortController();
    api.billing.settings
      .get(ctrl.signal)
      .then((s) => setDefaultTax(s.taxEnabled ? s.taxPercent : 0))
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [open, editing]);

  const taxPercent =
    typeof taxField === "number" && !Number.isNaN(taxField) ? taxField : defaultTax;
  const totals = sumLines(
    (lines ?? []).map((l) => ({
      quantity: Number(l?.quantity),
      unitPrice: Number(l?.unitPrice),
    })),
    taxPercent,
  );

  async function onSubmit(raw: ManualInvoiceValues) {
    const v = manualInvoiceSchema.parse(raw);
    setServerError(null);
    const body = {
      periodStart: v.periodStart || undefined,
      periodEnd: v.periodEnd || undefined,
      dueDate: v.dueDate || undefined,
      taxPercent: Number.isNaN(v.taxPercent) ? null : v.taxPercent,
      notes: v.notes,
      lines: v.lines,
    };
    try {
      const out = invoice
        ? await api.billing.invoices.update(invoice.id, body)
        : await api.billing.invoices.create({ tenantId: v.tenantId, ...body });
      toast.success(
        invoice ? t("admin.billing.manual.updated") : t("admin.billing.manual.created"),
      );
      onOpenChange(false);
      onSaved(out);
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["tenantId", "periodStart", "periodEnd", "dueDate", "taxPercent", "notes"],
          fallback: t("admin.billing.manual.saveFailed"),
        }),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {editing ? t("admin.billing.manual.editTitle") : t("admin.billing.manual.title")}
          </DialogTitle>
          <DialogDescription>{t("admin.billing.manual.description")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="inv-tenant"
            label={t("admin.billing.manual.tenant")}
            error={errors.tenantId ? t("admin.billing.manual.tenantRequired") : undefined}
            required
            className="sm:col-span-2"
          >
            <TenantSelect
              value={tenant}
              disabled={editing}
              onChange={(o) => {
                setTenant(o);
                setValue("tenantId", o?.value ?? "", { shouldValidate: true });
              }}
              placeholder={t("admin.billing.invoices.tenantPlaceholder")}
            />
          </FormField>
          <FormField
            id="inv-start"
            label={t("admin.billing.manual.periodStart")}
            error={errors.periodStart?.message}
          >
            <Input type="date" {...register("periodStart")} />
          </FormField>
          <FormField
            id="inv-end"
            label={t("admin.billing.manual.periodEnd")}
            error={errors.periodEnd ? t("admin.billing.manual.periodOrder") : undefined}
          >
            <Input type="date" {...register("periodEnd")} />
          </FormField>
          <FormField
            id="inv-due"
            label={t("admin.billing.manual.dueDate")}
            error={errors.dueDate?.message}
            hint={t("admin.billing.manual.dueDateHint")}
          >
            <Input type="date" {...register("dueDate")} />
          </FormField>
          <FormField
            id="inv-tax"
            label={t("admin.billing.manual.taxPercent")}
            error={errors.taxPercent?.message}
            hint={t("admin.billing.manual.taxHint")}
          >
            <Input
              type="number"
              min={0}
              max={100}
              step="0.01"
              {...register("taxPercent", {
                setValueAs: (v) => (v === "" ? Number.NaN : Number(v)),
              })}
            />
          </FormField>

          <fieldset className="grid gap-3 sm:col-span-2">
            <legend className="text-body-lg mb-2 font-medium">
              {t("admin.billing.manual.lines")}
            </legend>
            {fields.map((field, i) => (
              <div
                key={field.id}
                className="grid grid-cols-[1fr_5rem_9rem_auto] items-start gap-2"
                role="group"
                aria-label={`${t("admin.billing.manual.lines")} ${i + 1}`}
              >
                <FormField
                  id={`line-${i}-desc`}
                  label={t("admin.billing.manual.lineDescription")}
                  error={
                    errors.lines?.[i]?.description
                      ? t("admin.billing.manual.lineDescriptionRequired")
                      : undefined
                  }
                >
                  <Input
                    maxLength={500}
                    autoComplete="off"
                    {...register(`lines.${i}.description`)}
                  />
                </FormField>
                <FormField
                  id={`line-${i}-qty`}
                  label={t("admin.billing.manual.quantity")}
                  error={
                    errors.lines?.[i]?.quantity
                      ? t("admin.billing.manual.quantityInvalid")
                      : undefined
                  }
                >
                  <Input
                    type="number"
                    min={1}
                    step={1}
                    {...register(`lines.${i}.quantity`, { valueAsNumber: true })}
                  />
                </FormField>
                <FormField
                  id={`line-${i}-price`}
                  label={t("admin.billing.manual.unitPrice")}
                  error={
                    errors.lines?.[i]?.unitPrice
                      ? t("admin.billing.manual.unitPriceInvalid")
                      : undefined
                  }
                >
                  <Input
                    type="number"
                    step={1}
                    {...register(`lines.${i}.unitPrice`, { valueAsNumber: true })}
                  />
                </FormField>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="mt-7"
                  aria-label={t("admin.billing.manual.removeLine", { n: i + 1 })}
                  disabled={fields.length === 1}
                  onClick={() => remove(i)}
                >
                  <Trash2Icon aria-hidden />
                </Button>
              </div>
            ))}
            <p className="text-caption text-text-muted">
              {t("admin.billing.manual.unitPriceHint")}
            </p>
            <FieldError role="alert">
              {errors.lines?.root || errors.lines?.message
                ? t("admin.billing.manual.linesRequired")
                : null}
            </FieldError>
            <div>
              <Button
                type="button"
                variant="outline"
                onClick={() => append({ ...EMPTY_LINE })}
                disabled={fields.length >= 100}
              >
                <PlusIcon aria-hidden /> {t("admin.billing.manual.addLine")}
              </Button>
            </div>
          </fieldset>

          <dl
            aria-label={t("admin.billing.manual.liveTotals")}
            className="ml-auto w-full max-w-xs space-y-1 text-sm sm:col-span-2"
          >
            <div className="flex justify-between gap-4">
              <dt className="text-text-muted">{t("billing.subtotal")}</dt>
              <dd>
                <Money value={totals.subtotal} />
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-text-muted">{t("billing.tax", { percent: taxPercent })}</dt>
              <dd>
                <Money value={totals.taxAmount} />
              </dd>
            </div>
            <div className="text-body-lg flex justify-between gap-4 font-semibold">
              <dt>{t("billing.total")}</dt>
              <dd>
                <Money value={totals.total} />
              </dd>
            </div>
          </dl>

          <Controller
            control={control}
            name="notes"
            render={({ field }) => (
              <FormField
                id="inv-notes"
                label={t("admin.billing.manual.notes")}
                error={errors.notes?.message}
                className="sm:col-span-2"
              >
                <Textarea rows={2} maxLength={2000} {...field} />
              </FormField>
            )}
          />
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
              {t("common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
