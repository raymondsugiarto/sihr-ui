"use client";

import * as React from "react";
import {
  BanIcon,
  CheckCircle2Icon,
  DownloadIcon,
  Loader2Icon,
  PencilIcon,
  SendIcon,
  Undo2Icon,
  WalletIcon,
} from "lucide-react";
import { toast } from "sonner";
import { errorMessage, saveDownload, type InvoiceOutput } from "@hr/api/core";
import { useI18n } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { ConfirmDialog } from "@hr/ui/components/confirm-dialog";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import { invoiceActions } from "@/lib/billing";
import { ManualInvoiceDialog } from "./manual-invoice-dialog";
import { MarkPaidDialog } from "./mark-paid-dialog";
import { ReasonDialog } from "./reason-dialog";
import { RecordPaymentDialog } from "./record-payment-dialog";

interface InvoiceActionsProps {
  invoice: InvoiceOutput;
  /** Receives the invoice returned by an action (or null after a plain reload is wanted). */
  onChanged: (invoice: InvoiceOutput) => void;
}

/** The buttons an invoice offers to the signed-in staff member, by invoice status and role. */
export function InvoiceActions({ invoice, onChanged }: InvoiceActionsProps) {
  const { t } = useI18n();
  const { can } = useAuth();
  const actions = invoiceActions(invoice, can);
  const [editOpen, setEditOpen] = React.useState(false);
  const [issueOpen, setIssueOpen] = React.useState(false);
  const [voidOpen, setVoidOpen] = React.useState(false);
  const [payOpen, setPayOpen] = React.useState(false);
  const [markOpen, setMarkOpen] = React.useState(false);
  const [unmarkOpen, setUnmarkOpen] = React.useState(false);
  const [pdfBusy, setPdfBusy] = React.useState(false);

  async function issue() {
    try {
      onChanged(await api.billing.invoices.issue(invoice.id));
      toast.success(t("admin.billing.detail.issued"));
    } catch (err) {
      toast.error(errorMessage(err, t("admin.billing.detail.actionFailed")));
      throw err;
    }
  }

  async function voidInvoice(reason: string) {
    const out = await api.billing.invoices.void(invoice.id, reason);
    toast.success(t("admin.billing.detail.voided"));
    onChanged(out);
  }

  async function unmarkPaid(reason: string) {
    const out = await api.billing.invoices.unmarkPaid(invoice.id, reason);
    toast.success(t("billing.unmarkPaid.success"));
    onChanged(out);
  }

  async function downloadPdf() {
    setPdfBusy(true);
    try {
      saveDownload(await api.billing.invoices.pdf(invoice.id), `invoice-${invoice.id}.pdf`);
    } catch (err) {
      toast.error(errorMessage(err, t("billing.pdfFailed")));
    } finally {
      setPdfBusy(false);
    }
  }

  return (
    <>
      {actions.edit ? (
        <Button variant="outline" onClick={() => setEditOpen(true)}>
          <PencilIcon aria-hidden /> {t("admin.billing.detail.edit")}
        </Button>
      ) : null}
      {actions.issue ? (
        <Button onClick={() => setIssueOpen(true)}>
          <SendIcon aria-hidden /> {t("admin.billing.detail.issue")}
        </Button>
      ) : null}
      {actions.recordPayment ? (
        <Button onClick={() => setPayOpen(true)}>
          <WalletIcon aria-hidden /> {t("admin.billing.detail.recordPayment")}
        </Button>
      ) : null}
      {actions.markPaid ? (
        <Button variant="outline" onClick={() => setMarkOpen(true)}>
          <CheckCircle2Icon aria-hidden /> {t("billing.markPaid.action")}
        </Button>
      ) : null}
      {actions.unmarkPaid ? (
        <Button variant="outline" onClick={() => setUnmarkOpen(true)}>
          <Undo2Icon aria-hidden /> {t("billing.unmarkPaid.action")}
        </Button>
      ) : null}
      {actions.void ? (
        <Button variant="destructive" onClick={() => setVoidOpen(true)}>
          <BanIcon aria-hidden /> {t("admin.billing.detail.void")}
        </Button>
      ) : null}
      {actions.pdf ? (
        <Button variant="outline" onClick={() => void downloadPdf()} disabled={pdfBusy}>
          {pdfBusy ? (
            <Loader2Icon aria-hidden className="animate-spin" />
          ) : (
            <DownloadIcon aria-hidden />
          )}
          {t("billing.downloadPdf")}
        </Button>
      ) : null}

      <ManualInvoiceDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        invoice={invoice}
        onSaved={onChanged}
      />
      <ConfirmDialog
        open={issueOpen}
        onOpenChange={setIssueOpen}
        title={t("admin.billing.detail.issueTitle")}
        description={t("admin.billing.detail.issueBody")}
        confirmLabel={t("admin.billing.detail.issue")}
        onConfirm={issue}
      />
      <ReasonDialog
        open={voidOpen}
        onOpenChange={setVoidOpen}
        title={t("admin.billing.detail.voidTitle")}
        description={t("admin.billing.detail.voidBody")}
        confirmLabel={t("admin.billing.detail.voidConfirm")}
        onSubmit={voidInvoice}
      />
      <MarkPaidDialog
        invoice={invoice}
        open={markOpen}
        onOpenChange={setMarkOpen}
        onSaved={onChanged}
      />
      <ReasonDialog
        open={unmarkOpen}
        onOpenChange={setUnmarkOpen}
        title={t("billing.unmarkPaid.title", { number: invoice.number })}
        description={t("billing.unmarkPaid.description")}
        confirmLabel={t("billing.unmarkPaid.action")}
        onSubmit={unmarkPaid}
      />
      <RecordPaymentDialog
        invoice={invoice}
        open={payOpen}
        onOpenChange={setPayOpen}
        onSaved={onChanged}
      />
    </>
  );
}
