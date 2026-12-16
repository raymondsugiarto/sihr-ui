"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PlusIcon, SearchIcon } from "lucide-react";
import { toast } from "sonner";
import {
  INVOICE_FILTER_STATUSES,
  errorMessage,
  saveDownload,
  type ExportFormat,
  type InvoiceFilterStatus,
} from "@hr/api/core";
import { formatCivilDate } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import {
  InvoiceStatusBadge,
  Money,
  useInvoicePeriod,
} from "@hr/ui/components/billing/invoice-parts";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent } from "@hr/ui/components/card";
import { Input } from "@hr/ui/components/input";
import { PageHeader } from "@hr/ui/components/page-header";
import { PaginationBar } from "@hr/ui/components/pagination-bar";
import type { SelectOption } from "@hr/ui/components/search-select";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { useApiList } from "@hr/ui/hooks/use-api";
import { useDebouncedValue } from "@hr/ui/hooks/use-debounced-value";
import { useAuth } from "@/components/auth-provider";
import { GenerateAllDialog } from "@/components/billing/generate-all-dialog";
import { GenerateInvoiceDialog } from "@/components/billing/generate-invoice-dialog";
import { ManualInvoiceDialog } from "@/components/billing/manual-invoice-dialog";
import { TenantSelect } from "@/components/billing/tenant-select";
import { ExportButtons } from "@/components/export-buttons";
import { api } from "@/lib/api";

const PAGE_SIZE = 20;

export function InvoicesView() {
  const { t, locale } = useI18n();
  const { can } = useAuth();
  const router = useRouter();
  const period = useInvoicePeriod();
  const [status, setStatus] = React.useState<InvoiceFilterStatus | "">("");
  const [search, setSearch] = React.useState("");
  const debounced = useDebouncedValue(search.trim(), 300);
  const [tenant, setTenant] = React.useState<SelectOption | null>(null);
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [manualOpen, setManualOpen] = React.useState(false);
  const [genOpen, setGenOpen] = React.useState(false);
  const [genAllOpen, setGenAllOpen] = React.useState(false);

  // Deep links from the overview (?status=overdue) and the tenant page (?tenantId=…&tenantName=…).
  React.useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const s = q.get("status");
    if (s && (INVOICE_FILTER_STATUSES as readonly string[]).includes(s))
      setStatus(s as InvoiceFilterStatus);
    const text = q.get("search");
    if (text) setSearch(text);
    const tenantId = q.get("tenantId");
    if (tenantId) setTenant({ value: tenantId, label: q.get("tenantName") ?? tenantId });
  }, []);

  React.useEffect(() => setPage(1), [status, debounced, tenant, from, to]);

  const filters = React.useMemo(
    () => ({
      status: status || undefined,
      search: debounced || undefined,
      tenantId: tenant?.value,
      from: from || undefined,
      to: to || undefined,
    }),
    [status, debounced, tenant, from, to],
  );
  const load = React.useCallback(
    (signal: AbortSignal) =>
      api.billing.invoices.list({ ...filters, page, pageSize: PAGE_SIZE }, signal),
    [filters, page],
  );
  const { state, reload } = useApiList(load, t("admin.billing.invoices.loadFailed"));

  async function exportFile(format: ExportFormat) {
    try {
      saveDownload(await api.billing.invoices.export(format, filters), `invoices.${format}`);
    } catch (err) {
      toast.error(errorMessage(err, t("admin.billing.invoices.exportFailed")));
    }
  }

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={t("admin.nav.invoices")}
        description={t("admin.billing.invoices.description")}
        actions={
          <>
            <ExportButtons onExport={exportFile} disabled={state.kind !== "ok"} />
            {can("billing.write") ? (
              <>
                <Button variant="outline" onClick={() => setGenAllOpen(true)}>
                  {t("admin.billing.invoices.generateAll")}
                </Button>
                <Button variant="outline" onClick={() => setGenOpen(true)}>
                  {t("admin.billing.invoices.generate")}
                </Button>
                <Button onClick={() => setManualOpen(true)}>
                  <PlusIcon aria-hidden /> {t("admin.billing.invoices.new")}
                </Button>
              </>
            ) : null}
          </>
        }
      />
      <Card>
        <CardContent className="space-y-4">
          <div
            role="group"
            aria-label={t("admin.billing.invoices.statusFilter")}
            className="flex flex-wrap gap-2"
          >
            {(["", ...INVOICE_FILTER_STATUSES] as const).map((s) => (
              <Button
                key={s || "all"}
                size="sm"
                variant={status === s ? "default" : "outline"}
                aria-pressed={status === s}
                onClick={() => setStatus(s)}
              >
                {s ? t(`billing.status.${s}`) : t("admin.billing.invoices.all")}
              </Button>
            ))}
          </div>
          <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <SearchIcon
                aria-hidden
                className="text-text-muted absolute top-1/2 left-3 size-4 -translate-y-1/2"
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("admin.billing.invoices.searchPlaceholder")}
                aria-label={t("admin.billing.invoices.searchPlaceholder")}
                className="pl-9"
              />
            </div>
            <TenantSelect
              value={tenant}
              onChange={setTenant}
              placeholder={t("admin.billing.invoices.tenantPlaceholder")}
              aria-label={t("admin.billing.invoices.tenantPlaceholder")}
            />
            <Input
              type="date"
              value={from}
              max={to || undefined}
              onChange={(e) => setFrom(e.target.value)}
              aria-label={t("admin.billing.invoices.periodFrom")}
              title={t("admin.billing.invoices.periodFrom")}
            />
            <Input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(e) => setTo(e.target.value)}
              aria-label={t("admin.billing.invoices.periodTo")}
              title={t("admin.billing.invoices.periodTo")}
            />
          </div>
          {state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.items.length === 0 ? (
            <EmptyState message={t("admin.billing.invoices.empty")} />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("billing.number")}</TableHead>
                    <TableHead>{t("billing.company")}</TableHead>
                    <TableHead>{t("billing.period")}</TableHead>
                    <TableHead>{t("billing.dueDate")}</TableHead>
                    <TableHead>{t("common.status")}</TableHead>
                    <TableHead className="text-right">{t("billing.total")}</TableHead>
                    <TableHead className="text-right">{t("billing.balance")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell>
                        <Link
                          href={`/billing/invoices/${inv.id}`}
                          className="text-primary font-mono font-medium underline-offset-4 hover:underline"
                        >
                          {inv.number || t("billing.draftTitle")}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{inv.companyName}</div>
                        <div className="text-caption text-text-muted font-mono">
                          {inv.companyCode}
                        </div>
                      </TableCell>
                      <TableCell className="tabular-nums">{period(inv)}</TableCell>
                      <TableCell className="tabular-nums">
                        {formatCivilDate(inv.dueDate, locale)}
                      </TableCell>
                      <TableCell>
                        <InvoiceStatusBadge status={inv.status} overdue={inv.overdue} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Money value={inv.total} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Money value={inv.balance} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <PaginationBar
                page={page}
                totalPages={state.pagination.totalPages}
                totalItems={state.pagination.totalItems}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>
      <ManualInvoiceDialog
        open={manualOpen}
        onOpenChange={setManualOpen}
        invoice={null}
        onSaved={(inv) => router.push(`/billing/invoices/${inv.id}`)}
      />
      <GenerateInvoiceDialog
        open={genOpen}
        onOpenChange={setGenOpen}
        onCreated={(inv) => router.push(`/billing/invoices/${inv.id}`)}
      />
      <GenerateAllDialog open={genAllOpen} onOpenChange={setGenAllOpen} onDone={reload} />
    </>
  );
}
