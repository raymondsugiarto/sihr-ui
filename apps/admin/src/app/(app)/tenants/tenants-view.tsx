"use client";

import * as React from "react";
import Link from "next/link";
import { PlusIcon, SearchIcon } from "lucide-react";
import { TENANT_STATUSES, type TenantStatus } from "@hr/api/platform";
import { formatNumber } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent } from "@hr/ui/components/card";
import { Input } from "@hr/ui/components/input";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { PageHeader } from "@hr/ui/components/page-header";
import { PaginationBar } from "@hr/ui/components/pagination-bar";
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
import { TenantStatusBadge } from "@/components/tenant-status-badge";
import { api } from "@/lib/api";
import { formatInstant } from "@/lib/format";
import { CreateTenantDialog } from "./create-tenant-dialog";

export function TenantsView() {
  const { t, locale } = useI18n();
  const { can } = useAuth();
  const [search, setSearch] = React.useState("");
  const debounced = useDebouncedValue(search.trim(), 300);
  const [status, setStatus] = React.useState<TenantStatus | "">("");
  const [page, setPage] = React.useState(1);
  const [createOpen, setCreateOpen] = React.useState(false);

  React.useEffect(() => setPage(1), [debounced, status]);

  const load = React.useCallback(
    (signal: AbortSignal) =>
      api.tenants.list(
        { search: debounced || undefined, status: status || undefined, page, pageSize: 20 },
        signal,
      ),
    [debounced, status, page],
  );
  const { state, reload } = useApiList(load, t("admin.tenants.loadFailed"));

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={t("admin.nav.tenants")}
        description={t("admin.tenants.description")}
        actions={
          can("tenant.create") ? (
            <Button onClick={() => setCreateOpen(true)}>
              <PlusIcon aria-hidden /> {t("admin.tenants.new")}
            </Button>
          ) : null
        }
      />
      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1 sm:max-w-sm">
              <SearchIcon
                aria-hidden
                className="text-text-muted absolute top-1/2 left-3 size-4 -translate-y-1/2"
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("admin.tenants.searchPlaceholder")}
                aria-label={t("admin.tenants.searchPlaceholder")}
                className="pl-9"
              />
            </div>
            <NativeSelect
              value={status}
              onChange={(e) => setStatus(e.target.value as TenantStatus | "")}
              aria-label={t("common.status")}
            >
              <NativeSelectOption value="">{t("common.allStatuses")}</NativeSelectOption>
              {TENANT_STATUSES.map((s) => (
                <NativeSelectOption key={s} value={s}>
                  {t(`tenantStatus.${s}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          {state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.items.length === 0 ? (
            <EmptyState message={t("admin.tenants.empty")} />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("common.name")}</TableHead>
                    <TableHead>{t("admin.tenants.code")}</TableHead>
                    <TableHead>{t("common.status")}</TableHead>
                    <TableHead>{t("admin.tenants.plan")}</TableHead>
                    <TableHead className="text-right">{t("admin.tenants.employees")}</TableHead>
                    <TableHead>{t("admin.tenants.created")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((tn) => (
                    <TableRow key={tn.id}>
                      <TableCell>
                        <Link
                          href={`/tenants/${tn.id}`}
                          className="text-primary font-medium underline-offset-4 hover:underline"
                        >
                          {tn.name}
                        </Link>
                      </TableCell>
                      <TableCell className="font-mono">{tn.code}</TableCell>
                      <TableCell>
                        <TenantStatusBadge status={tn.status} />
                      </TableCell>
                      <TableCell>{tn.planCode || "—"}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatNumber(tn.employeeCount, locale)} /{" "}
                        {formatNumber(tn.maxEmployees, locale)}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {formatInstant(tn.createdAt, locale)}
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
          <p className="text-caption text-text-muted">{t("admin.privacyNote")}</p>
        </CardContent>
      </Card>
      <CreateTenantDialog open={createOpen} onOpenChange={setCreateOpen} onSaved={reload} />
    </>
  );
}
