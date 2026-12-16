"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2Icon, PlayIcon, PlusIcon, SettingsIcon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import type { InvoiceOutput } from "@hr/api/core";
import { formatCivilDate, formatNumber } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import {
  InvoiceStatusBadge,
  Money,
  useInvoicePeriod,
} from "@hr/ui/components/billing/invoice-parts";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { PageHeader } from "@hr/ui/components/page-header";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { useApiList, useApiResource } from "@hr/ui/hooks/use-api";
import { useAuth } from "@/components/auth-provider";
import { GenerateInvoiceDialog } from "@/components/billing/generate-invoice-dialog";
import { api } from "@/lib/api";

function Stat({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-h3 tabular-nums">{children}</CardTitle>
        {hint ? <p className="text-caption text-text-muted">{hint}</p> : null}
      </CardHeader>
    </Card>
  );
}

function InvoiceMiniTable({ items }: { items: InvoiceOutput[] }) {
  const { t, locale } = useI18n();
  const period = useInvoicePeriod();
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("billing.number")}</TableHead>
          <TableHead>{t("billing.company")}</TableHead>
          <TableHead>{t("billing.period")}</TableHead>
          <TableHead>{t("billing.dueDate")}</TableHead>
          <TableHead>{t("common.status")}</TableHead>
          <TableHead className="text-right">{t("billing.balance")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((inv) => (
          <TableRow key={inv.id}>
            <TableCell>
              <Link
                href={`/billing/invoices/${inv.id}`}
                className="text-primary font-mono font-medium underline-offset-4 hover:underline"
              >
                {inv.number || t("billing.draftTitle")}
              </Link>
            </TableCell>
            <TableCell>{inv.companyName}</TableCell>
            <TableCell className="tabular-nums">{period(inv)}</TableCell>
            <TableCell className="tabular-nums">{formatCivilDate(inv.dueDate, locale)}</TableCell>
            <TableCell>
              <InvoiceStatusBadge status={inv.status} overdue={inv.overdue} />
            </TableCell>
            <TableCell className="text-right">
              <Money value={inv.balance} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function InvoiceSection({
  title,
  empty,
  failed,
  status,
}: {
  title: string;
  empty: string;
  failed: string;
  status?: "overdue";
}) {
  const { t } = useI18n();
  const load = React.useCallback(
    (signal: AbortSignal) => api.billing.invoices.list({ status, page: 1, pageSize: 5 }, signal),
    [status],
  );
  const { state, reload } = useApiList(load, failed);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {state.kind === "loading" ? (
          <LoadingState rows={3} />
        ) : state.kind === "forbidden" ? (
          <ForbiddenState message={state.message} />
        ) : state.kind === "error" ? (
          <ErrorState message={state.message} onRetry={reload} />
        ) : state.items.length === 0 ? (
          <EmptyState message={empty} />
        ) : (
          <InvoiceMiniTable items={state.items} />
        )}
        <div className="pt-3">
          <Button
            nativeButton={false}
            variant="link"
            render={
              <Link href={status ? `/billing/invoices?status=${status}` : "/billing/invoices"} />
            }
          >
            {t("admin.billing.overview.viewAll")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

/** The statuses the summary counts (expired checkout invoices are not counted there). */
const COUNTED_STATUSES = ["draft", "issued", "paid", "void", "overdue"] as const;

export function BillingOverviewView() {
  const { t, locale } = useI18n();
  const { can } = useAuth();
  const router = useRouter();
  const [genOpen, setGenOpen] = React.useState(false);
  const load = React.useCallback((signal: AbortSignal) => api.billing.summary(signal), []);
  const { state, reload } = useApiResource(load, t("admin.billing.overview.loadFailed"));
  const [jobsBusy, setJobsBusy] = React.useState(false);

  async function runJobs() {
    setJobsBusy(true);
    try {
      const out = await api.billing.runJobs();
      toast.success(
        t("billing.jobs.success", {
          trials: out.trialsEnded,
          lapsed: out.lapsed,
          overage: out.overageInvoices,
          expired: out.virtualAccountsExpired,
        }),
      );
      if (out.errors.length > 0)
        toast.error(t("billing.jobs.errors", { count: out.errors.length }));
      reload();
    } catch (err) {
      toast.error(errorMessage(err, t("common.actionFailed")));
    } finally {
      setJobsBusy(false);
    }
  }

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={t("admin.nav.billingOverview")}
        description={t("admin.billing.overview.description")}
        actions={
          <>
            {can("billing.write") ? (
              <Button onClick={() => setGenOpen(true)}>
                <PlusIcon aria-hidden /> {t("admin.billing.overview.generate")}
              </Button>
            ) : null}
            {can("billing.write") ? (
              <Button variant="outline" onClick={() => void runJobs()} disabled={jobsBusy}>
                {jobsBusy ? (
                  <Loader2Icon aria-hidden className="animate-spin" />
                ) : (
                  <PlayIcon aria-hidden />
                )}
                {t("billing.jobs.action")}
              </Button>
            ) : null}
            <Button
              nativeButton={false}
              variant="outline"
              render={<Link href="/billing/settings" />}
            >
              <SettingsIcon aria-hidden /> {t("admin.billing.overview.settings")}
            </Button>
          </>
        }
      />
      {state.kind === "loading" ? (
        <LoadingState rows={3} />
      ) : state.kind === "error" || state.kind === "notFound" ? (
        <ErrorState message={state.message} onRetry={reload} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat
              label={t("admin.billing.overview.outstanding")}
              hint={t("admin.billing.overview.outstandingHint")}
            >
              <Money value={state.data.outstanding} />
            </Stat>
            <Stat
              label={t("admin.billing.overview.overdue")}
              hint={t("admin.billing.overview.overdueHint")}
            >
              <Money value={state.data.overdue} className="text-danger" />
            </Stat>
            <Stat
              label={t("admin.billing.overview.paidThisMonth")}
              hint={t("admin.billing.overview.paidHint")}
            >
              <Money value={state.data.paidThisMonth} />
            </Stat>
          </div>
          <Card>
            <CardHeader>
              <CardTitle>{t("admin.billing.overview.counts")}</CardTitle>
              <CardDescription>
                {t("admin.billing.overview.asOf", {
                  date: formatCivilDate(state.data.asOf, locale),
                })}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {COUNTED_STATUSES.map((s) => (
                  <li key={s}>
                    <Link
                      href={`/billing/invoices?status=${s}`}
                      className="hover:bg-muted flex flex-col rounded-lg border p-3"
                    >
                      <span className="text-small text-text-muted">{t(`billing.status.${s}`)}</span>
                      <span className="text-h3 tabular-nums">
                        {formatNumber(state.data.counts[s], locale)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </>
      )}
      <div className="grid gap-6">
        <InvoiceSection
          title={t("admin.billing.overview.attention")}
          empty={t("admin.billing.overview.attentionEmpty")}
          failed={t("admin.billing.overview.attentionLoadFailed")}
          status="overdue"
        />
        <InvoiceSection
          title={t("admin.billing.overview.recent")}
          empty={t("admin.billing.overview.recentEmpty")}
          failed={t("admin.billing.overview.recentLoadFailed")}
        />
      </div>
      <GenerateInvoiceDialog
        open={genOpen}
        onOpenChange={setGenOpen}
        onCreated={(inv) => router.push(`/billing/invoices/${inv.id}`)}
      />
    </>
  );
}
