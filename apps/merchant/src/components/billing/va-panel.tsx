"use client";

import * as React from "react";
import { CopyIcon, ExternalLinkIcon } from "lucide-react";
import { toast } from "sonner";
import type { VirtualAccountOutput } from "@hr/api/core";
import { formatMoney } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { useFormat } from "@/components/tenant-provider";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <dt className="text-small text-text-muted">{label}</dt>
      <dd className="text-body sm:text-right">{children}</dd>
    </div>
  );
}

/** The virtual account to transfer into: bank, number (copyable), exact amount and deadline. */
export function VirtualAccountPanel({ va }: { va: VirtualAccountOutput }) {
  const { t, locale } = useI18n();
  const f = useFormat();

  async function copy() {
    try {
      await navigator.clipboard.writeText(va.virtualAccountNo);
      toast.success(t("billing.va.copied"));
    } catch {
      toast.error(t("common.actionFailed"));
    }
  }

  return (
    <section
      aria-label={t("billing.va.title")}
      className="bg-muted/40 space-y-3 rounded-lg border p-4"
    >
      <dl className="space-y-3">
        <Row label={t("billing.va.bank")}>
          <span className="font-medium">{va.bankName || va.bank.toUpperCase()}</span>
        </Row>
        <Row label={t("billing.va.number")}>
          <span className="flex items-center gap-1 sm:justify-end">
            <span className="text-h3 font-mono tabular-nums">{va.virtualAccountNo}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t("billing.va.copy")}
              onClick={() => void copy()}
            >
              <CopyIcon aria-hidden />
            </Button>
          </span>
        </Row>
        {va.accountName ? <Row label={t("billing.va.name")}>{va.accountName}</Row> : null}
        <Row label={t("billing.va.amount")}>
          <span className="text-h3 tabular-nums">{formatMoney(va.amount, locale)}</span>
        </Row>
        <Row label={t("billing.va.expires")}>
          <span className="tabular-nums">{f.dateTime(va.expiresAt)}</span>
        </Row>
      </dl>
      <p className="text-small text-text-muted">{t("billing.va.note")}</p>
      {va.howToPayUrl ? (
        <Button
          nativeButton={false}
          variant="outline"
          render={<a href={va.howToPayUrl} target="_blank" rel="noopener noreferrer" />}
        >
          <ExternalLinkIcon aria-hidden /> {t("billing.va.howToPay")}
        </Button>
      ) : null}
    </section>
  );
}
