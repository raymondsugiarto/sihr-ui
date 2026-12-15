"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage, type InvoiceOutput } from "@hr/api/core";
import { useI18n } from "@hr/core/i18n";
import { InvoiceLinesTable, InvoiceTotals } from "@hr/ui/components/billing/invoice-parts";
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
import { api } from "@/lib/api";
import { todayLocal } from "@/lib/billing";
import { TenantSelect } from "./tenant-select";

interface GenerateInvoiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The created draft. */
  onCreated: (invoice: InvoiceOutput) => void;
  /** Preselect a company (e.g. from a subscription row). */
  tenant?: SelectOption | null;
}

/**
 * Generate a draft from a subscription. The dry-run preview is mandatory: the create button stays
 * disabled until a preview of the current inputs has been shown, and any input change discards it.
 */
export function GenerateInvoiceDialog({
  open,
  onOpenChange,
  onCreated,
  tenant: initialTenant = null,
}: GenerateInvoiceDialogProps) {
  const { t } = useI18n();
  const [tenant, setTenant] = React.useState<SelectOption | null>(null);
  const [periodStart, setPeriodStart] = React.useState("");
  const [periodEnd, setPeriodEnd] = React.useState("");
  const [preview, setPreview] = React.useState<InvoiceOutput | null>(null);
  const [busy, setBusy] = React.useState<"preview" | "create" | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setTenant(initialTenant);
    setPeriodStart(todayLocal());
    setPeriodEnd("");
    setPreview(null);
    setError(null);
  }, [open, initialTenant]);

  const input =
    tenant && periodStart
      ? { tenantId: tenant.value, periodStart, periodEnd: periodEnd || undefined }
      : null;

  function changed<T>(set: (v: T) => void) {
    return (v: T) => {
      set(v);
      setPreview(null);
      setError(null);
    };
  }

  async function runPreview() {
    if (!input) return;
    setBusy("preview");
    setError(null);
    try {
      setPreview(await api.billing.invoices.generate(input, true));
    } catch (err) {
      setPreview(null);
      setError(errorMessage(err, t("admin.billing.generate.previewFailed")));
    } finally {
      setBusy(null);
    }
  }

  async function create() {
    if (!input || !preview) return;
    setBusy("create");
    setError(null);
    try {
      const out = await api.billing.invoices.generate(input, false);
      toast.success(t("admin.billing.generate.created"));
      onOpenChange(false);
      onCreated(out);
    } catch (err) {
      setError(errorMessage(err, t("admin.billing.generate.createFailed")));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => busy === null && onOpenChange(o)}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("admin.billing.generate.title")}</DialogTitle>
          <DialogDescription>{t("admin.billing.generate.description")}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="gen-tenant"
            label={t("admin.billing.manual.tenant")}
            required
            className="sm:col-span-2"
          >
            <TenantSelect
              value={tenant}
              onChange={changed(setTenant)}
              placeholder={t("admin.billing.invoices.tenantPlaceholder")}
            />
          </FormField>
          <FormField id="gen-start" label={t("admin.billing.generate.periodStart")} required>
            <Input
              type="date"
              value={periodStart}
              onChange={(e) => changed(setPeriodStart)(e.target.value)}
            />
          </FormField>
          <FormField
            id="gen-end"
            label={t("admin.billing.generate.periodEnd")}
            hint={t("admin.billing.generate.periodEndHint")}
          >
            <Input
              type="date"
              value={periodEnd}
              min={periodStart || undefined}
              onChange={(e) => changed(setPeriodEnd)(e.target.value)}
            />
          </FormField>
        </div>
        {preview ? (
          <section aria-label={t("admin.billing.generate.previewTitle")} className="grid gap-3">
            <h3 className="text-body-lg font-medium">{t("admin.billing.generate.previewTitle")}</h3>
            <p className="text-small text-text-muted">{t("admin.billing.generate.previewNote")}</p>
            <InvoiceLinesTable lines={preview.lines} />
            <InvoiceTotals invoice={preview} />
          </section>
        ) : null}
        <FieldError role="alert">{error}</FieldError>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy !== null}>
            {t("common.cancel")}
          </Button>
          <Button variant="outline" onClick={runPreview} disabled={!input || busy !== null}>
            {busy === "preview" ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
            {t("admin.billing.generate.preview")}
          </Button>
          <Button onClick={create} disabled={!preview || busy !== null}>
            {busy === "create" ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
            {t("admin.billing.generate.create")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
