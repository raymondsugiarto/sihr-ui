"use client";

import * as React from "react";
import type { InvoiceLineOutput, InvoiceOutput, PaymentOutput } from "@hr/api/core";
import { formatCivilDate, formatMoney, formatNumber } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { cn } from "@hr/ui/lib/utils";

const TONE = {
  draft: "secondary",
  issued: "info",
  paid: "success",
  void: "outline",
  overdue: "destructive",
  expired: "outline",
} as const;

/** Status of an invoice; an issued invoice past its due date shows "Overdue" instead. */
export function InvoiceStatusBadge({
  status,
  overdue,
}: {
  status: InvoiceOutput["status"];
  overdue?: boolean;
}) {
  const { t } = useI18n();
  const shown = status === "issued" && overdue ? "overdue" : status;
  return <Badge variant={TONE[shown]}>{t(`billing.status.${shown}`)}</Badge>;
}

/** "01 Dec 2026 to 31 Dec 2026"; "—" when the invoice has no period. */
export function useInvoicePeriod() {
  const { t, locale } = useI18n();
  return React.useCallback(
    (inv: Pick<InvoiceOutput, "periodStart" | "periodEnd">) => {
      if (!inv.periodStart && !inv.periodEnd) return "—";
      return t("billing.periodRange", {
        from: formatCivilDate(inv.periodStart, locale),
        to: formatCivilDate(inv.periodEnd, locale),
      });
    },
    [t, locale],
  );
}

export function Money({ value, className }: { value: number; className?: string }) {
  const { locale } = useI18n();
  return (
    <span className={cn("tabular-nums", value < 0 && "text-danger", className)}>
      {formatMoney(value, locale)}
    </span>
  );
}

export function InvoiceLinesTable({ lines }: { lines: InvoiceLineOutput[] }) {
  const { t, locale } = useI18n();
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("billing.description")}</TableHead>
          <TableHead className="text-right">{t("billing.quantity")}</TableHead>
          <TableHead className="text-right">{t("billing.unitPrice")}</TableHead>
          <TableHead className="text-right">{t("billing.amount")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {[...lines]
          .sort((a, b) => a.position - b.position)
          .map((l) => (
            <TableRow key={l.id}>
              <TableCell className="whitespace-normal">{l.description}</TableCell>
              <TableCell className="text-right tabular-nums">
                {formatNumber(l.quantity, locale)}
              </TableCell>
              <TableCell className="text-right">
                <Money value={l.unitPrice} />
              </TableCell>
              <TableCell className="text-right">
                <Money value={l.amount} />
              </TableCell>
            </TableRow>
          ))}
      </TableBody>
    </Table>
  );
}

function TotalRow({
  label,
  children,
  strong,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
  strong?: boolean;
}) {
  return (
    <div className={cn("flex justify-between gap-6", strong && "text-body-lg font-semibold")}>
      <dt className={cn(!strong && "text-text-muted")}>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function InvoiceTotals({
  invoice,
}: {
  invoice: Pick<
    InvoiceOutput,
    "subtotal" | "taxPercent" | "taxAmount" | "total" | "amountPaid" | "balance"
  >;
}) {
  const { t } = useI18n();
  return (
    <dl className="ml-auto w-full max-w-sm space-y-2 text-sm">
      <TotalRow label={t("billing.subtotal")}>
        <Money value={invoice.subtotal} />
      </TotalRow>
      <TotalRow label={t("billing.tax", { percent: invoice.taxPercent })}>
        <Money value={invoice.taxAmount} />
      </TotalRow>
      <TotalRow label={t("billing.total")} strong>
        <Money value={invoice.total} />
      </TotalRow>
      <TotalRow label={t("billing.paidAmount")}>
        <Money value={invoice.amountPaid} />
      </TotalRow>
      <TotalRow label={t("billing.balance")} strong>
        <Money value={invoice.balance} />
      </TotalRow>
    </dl>
  );
}

interface PaymentsTableProps {
  payments: PaymentOutput[];
  /** Formats an instant in the viewer's zone. */
  formatInstant: (value: string | null | undefined) => string;
  /** Show who recorded / reversed (staff only). */
  staff?: boolean;
  /** Per-row action cell (e.g. the reverse button). */
  renderAction?: (payment: PaymentOutput) => React.ReactNode;
}

export function PaymentsTable({
  payments,
  formatInstant,
  staff,
  renderAction,
}: PaymentsTableProps) {
  const { t } = useI18n();
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("billing.paidOn")}</TableHead>
          <TableHead>{t("billing.method")}</TableHead>
          <TableHead>{t("billing.reference")}</TableHead>
          {staff ? <TableHead>{t("billing.recordedBy")}</TableHead> : null}
          <TableHead className="text-right">{t("billing.amount")}</TableHead>
          {renderAction ? (
            <TableHead className="w-24 text-right">
              <span className="sr-only">{t("common.actions")}</span>
            </TableHead>
          ) : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {payments.map((p) => (
          <TableRow key={p.id} className={cn(p.reversed && "text-text-muted")}>
            <TableCell className="tabular-nums">{formatInstant(p.paidAt)}</TableCell>
            <TableCell className="whitespace-normal">
              {t(`billing.method.${p.method}`)}
              {p.note ? <div className="text-caption text-text-muted">{p.note}</div> : null}
              {p.reversed ? (
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{t("billing.reversedBadge")}</Badge>
                  {staff && p.reverseReason ? (
                    <span className="text-caption">
                      {t("billing.reversedInfo", {
                        date: formatInstant(p.reversedAt),
                        by: p.reversedBy ?? "—",
                        reason: p.reverseReason,
                      })}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </TableCell>
            <TableCell className="font-mono">{p.reference || "—"}</TableCell>
            {staff ? (
              <TableCell className="font-mono text-xs">{p.recordedBy || "—"}</TableCell>
            ) : null}
            <TableCell className={cn("text-right", p.reversed && "line-through")}>
              <Money value={p.amount} />
            </TableCell>
            {renderAction ? <TableCell className="text-right">{renderAction(p)}</TableCell> : null}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
