"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage, type InvoiceOutput, type VirtualAccountOutput } from "@hr/api/core";
import { useI18n } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@hr/ui/components/card";
import { FormField } from "@hr/ui/components/form-field";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { ErrorState, LoadingState } from "@hr/ui/components/states";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { api } from "@/lib/api";
import { VirtualAccountPanel } from "./va-panel";

/** Whether the company pays this invoice online (plan purchases and overage, not contracts). */
export function payableOnline(inv: InvoiceOutput): boolean {
  return (
    (inv.purpose === "checkout" || inv.purpose === "overage") &&
    (inv.status === "issued" || inv.status === "expired") &&
    inv.balance > 0
  );
}

/** The virtual account of an unpaid self-serve invoice, or a bank choice to open one. */
export function PayInvoiceCard({ invoice }: { invoice: InvoiceOutput }) {
  const { t } = useI18n();
  const [va, setVa] = React.useState<VirtualAccountOutput | null>(invoice.virtualAccount ?? null);
  const closed = invoice.status === "expired" && invoice.purpose === "checkout";
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("billing.va.title")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {va ? (
          <VirtualAccountPanel va={va} />
        ) : closed ? (
          <p className="text-small text-text-muted">{t("billing.va.expiredInvoice")}</p>
        ) : (
          <BankChoice invoiceId={invoice.id} onOpened={setVa} />
        )}
      </CardContent>
    </Card>
  );
}

function BankChoice({
  invoiceId,
  onOpened,
}: {
  invoiceId: string;
  onOpened: (va: VirtualAccountOutput) => void;
}) {
  const { t } = useI18n();
  const load = React.useCallback((signal: AbortSignal) => api.billing.catalog(signal), []);
  const { state, reload } = useApiResource(load, t("billing.catalog.loadFailed"));
  const [bank, setBank] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  if (state.kind === "loading") return <LoadingState rows={2} />;
  if (state.kind !== "ok") return <ErrorState message={state.message} onRetry={reload} />;
  const banks = state.data.banks;
  if (!state.data.onlinePayment || banks.length === 0) {
    return <p className="text-small text-text-muted">{t("billing.catalog.offline")}</p>;
  }
  const chosen = bank || banks[0]?.key || "";

  async function pay() {
    setBusy(true);
    try {
      const out = await api.billing.invoices.pay(invoiceId, { bank: chosen });
      onOpened(out.payment);
      toast.success(t("billing.catalog.success"));
    } catch (err) {
      toast.error(errorMessage(err, t("common.actionFailed")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <FormField id="pay-bank" label={t("billing.catalog.bank")} className="sm:w-64">
        <NativeSelect className="w-full" value={chosen} onChange={(e) => setBank(e.target.value)}>
          {banks.map((b) => (
            <NativeSelectOption key={b.key} value={b.key}>
              {b.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </FormField>
      <Button onClick={() => void pay()} disabled={busy}>
        {busy ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
        {t("billing.va.newAccount")}
      </Button>
    </div>
  );
}
