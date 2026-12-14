"use client";

import * as React from "react";
import { useT } from "@hr/core/i18n";
import { Input } from "@hr/ui/components/input";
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
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";

interface AuditLogListProps {
  entityType?: string;
  entityId?: string;
  /** Show the entity-type / action filters (the full audit page). */
  showFilters?: boolean;
}

/** Renders the audit diff (`{field: {old, new}}`, audit.Diff) or any other JSON compactly. */
export function ChangesView({ changes }: { changes: unknown }) {
  if (changes === null || changes === undefined) return <span className="text-text-muted">—</span>;
  if (typeof changes === "object" && !Array.isArray(changes)) {
    const entries = Object.entries(changes as Record<string, unknown>);
    if (entries.length === 0) return <span className="text-text-muted">—</span>;
    return (
      <ul className="space-y-1">
        {entries.slice(0, 20).map(([key, value]) => {
          const v = value as { old?: unknown; new?: unknown } | null;
          const isDiff = v !== null && typeof v === "object" && ("old" in v || "new" in v);
          return (
            <li key={key} className="text-caption break-all">
              <span className="font-medium">{key}</span>:{" "}
              {isDiff ? (
                <>
                  <span className="text-text-muted line-through">
                    {JSON.stringify(v.old ?? null)}
                  </span>{" "}
                  → <span>{JSON.stringify(v.new ?? null)}</span>
                </>
              ) : (
                <span>{JSON.stringify(value)}</span>
              )}
            </li>
          );
        })}
      </ul>
    );
  }
  return <code className="text-caption break-all">{JSON.stringify(changes)}</code>;
}

export function AuditLogList({ entityType, entityId, showFilters = false }: AuditLogListProps) {
  const t = useT();
  const fmt = useFormat();
  const [typeFilter, setTypeFilter] = React.useState(entityType ?? "");
  const [action, setAction] = React.useState("");
  const debouncedType = useDebouncedValue(typeFilter.trim(), 300);
  const debouncedAction = useDebouncedValue(action.trim(), 300);
  const [page, setPage] = React.useState(1);

  React.useEffect(() => setPage(1), [debouncedType, debouncedAction]);

  const load = React.useCallback(
    (signal: AbortSignal) =>
      api.audit.list(
        {
          entityType: debouncedType || undefined,
          entityId,
          action: debouncedAction || undefined,
          page,
          pageSize: 20,
        },
        signal,
      ),
    [debouncedType, debouncedAction, entityId, page],
  );
  const { state, reload } = useApiList(load, t("audit.loadFailed"));

  return (
    <div className="space-y-4">
      {showFilters ? (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            placeholder={t("audit.entityTypePlaceholder")}
            aria-label={t("audit.entityType")}
            className="sm:max-w-xs"
          />
          <Input
            value={action}
            onChange={(e) => setAction(e.target.value)}
            placeholder={t("audit.actionPlaceholder")}
            aria-label={t("audit.action")}
            className="sm:max-w-xs"
          />
        </div>
      ) : null}
      {state.kind === "loading" ? (
        <LoadingState />
      ) : state.kind === "forbidden" ? (
        <ForbiddenState message={state.message} />
      ) : state.kind === "error" ? (
        <ErrorState message={state.message} onRetry={reload} />
      ) : state.items.length === 0 ? (
        <EmptyState message={t("audit.empty")} />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("audit.when")}</TableHead>
                <TableHead>{t("audit.actor")}</TableHead>
                <TableHead>{t("audit.action")}</TableHead>
                <TableHead>{t("audit.entity")}</TableHead>
                <TableHead>{t("audit.changes")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.items.map((log) => (
                <TableRow key={log.id} className="align-top">
                  <TableCell className="whitespace-nowrap tabular-nums">
                    {fmt.dateTime(log.createdAt)}
                  </TableCell>
                  <TableCell>
                    <div className="text-caption font-mono">
                      {log.actorUserId ? log.actorUserId.slice(0, 8) : "—"}
                    </div>
                    <div className="text-caption text-text-muted">{log.actorRole}</div>
                  </TableCell>
                  <TableCell>{log.action}</TableCell>
                  <TableCell>
                    <div>{log.entityType}</div>
                    <div className="text-caption text-text-muted font-mono">
                      {log.entityId.slice(0, 8)}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-md whitespace-normal">
                    <ChangesView changes={log.changes} />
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
    </div>
  );
}
