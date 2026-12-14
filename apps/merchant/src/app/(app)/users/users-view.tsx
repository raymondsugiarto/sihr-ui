"use client";

import * as React from "react";
import { MoreHorizontalIcon, SearchIcon, UserPlusIcon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import { TENANT_ROLES, type TenantRole, type UserOutput, type UserStatus } from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent } from "@hr/ui/components/card";
import { ConfirmDialog } from "@hr/ui/components/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@hr/ui/components/dropdown-menu";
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
import { UserStatusBadge } from "@/components/status-badges";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";
import { InviteUserDialog } from "./invite-user-dialog";
import { RoleDialog } from "./role-dialog";

const PAGE_SIZE = 20;

type PendingAction = { kind: "disable" | "enable" | "resetDevice"; user: UserOutput } | null;

export function UsersView() {
  const t = useT();
  const fmt = useFormat();
  const { user: me } = useAuth();
  const [search, setSearch] = React.useState("");
  const debounced = useDebouncedValue(search.trim(), 300);
  const [role, setRole] = React.useState<TenantRole | "">("");
  const [status, setStatus] = React.useState<UserStatus | "">("");
  const [page, setPage] = React.useState(1);
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [roleUser, setRoleUser] = React.useState<UserOutput | null>(null);
  const [pending, setPending] = React.useState<PendingAction>(null);

  React.useEffect(() => setPage(1), [debounced, role, status]);

  const load = React.useCallback(
    (signal: AbortSignal) =>
      api.users.list(
        {
          search: debounced || undefined,
          role: role || undefined,
          status: status || undefined,
          page,
          pageSize: PAGE_SIZE,
        },
        signal,
      ),
    [debounced, role, status, page],
  );
  const { state, reload } = useApiList(load, t("users.loadFailed"));

  async function runPending() {
    if (!pending) return;
    const { kind, user } = pending;
    try {
      if (kind === "disable") await api.users.disable(user.id);
      else if (kind === "enable") await api.users.enable(user.id);
      else await api.users.resetDevice(user.id);
      toast.success(t(`users.${kind}Done`, { name: user.fullName }));
      reload();
    } catch (err) {
      toast.error(errorMessage(err, t("common.actionFailed")));
      throw err;
    }
  }

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={t("nav.users")}
        description={t("users.description")}
        actions={
          <Button onClick={() => setInviteOpen(true)}>
            <UserPlusIcon aria-hidden /> {t("users.invite")}
          </Button>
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
                placeholder={t("users.searchPlaceholder")}
                aria-label={t("users.searchPlaceholder")}
                className="pl-9"
              />
            </div>
            <NativeSelect
              value={role}
              onChange={(e) => setRole(e.target.value as TenantRole | "")}
              aria-label={t("users.role")}
            >
              <NativeSelectOption value="">{t("users.allRoles")}</NativeSelectOption>
              {TENANT_ROLES.map((r) => (
                <NativeSelectOption key={r} value={r}>
                  {t(`role.${r}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <NativeSelect
              value={status}
              onChange={(e) => setStatus(e.target.value as UserStatus | "")}
              aria-label={t("common.status")}
            >
              <NativeSelectOption value="">{t("common.allStatuses")}</NativeSelectOption>
              {(["invited", "active", "disabled"] as const).map((s) => (
                <NativeSelectOption key={s} value={s}>
                  {t(`userStatus.${s}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>

          {state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.items.length === 0 ? (
            <EmptyState message={t("users.empty")} />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("common.name")}</TableHead>
                    <TableHead>{t("users.role")}</TableHead>
                    <TableHead>{t("common.status")}</TableHead>
                    <TableHead>{t("users.device")}</TableHead>
                    <TableHead>{t("users.lastLogin")}</TableHead>
                    <TableHead className="w-16 text-right">
                      <span className="sr-only">{t("common.actions")}</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell>
                        <div className="font-medium">{u.fullName}</div>
                        <div className="text-caption text-text-muted">{u.email}</div>
                      </TableCell>
                      <TableCell>{t(`role.${u.role}`)}</TableCell>
                      <TableCell>
                        <UserStatusBadge status={u.status} />
                      </TableCell>
                      <TableCell>{u.deviceBound ? t("users.deviceBound") : "—"}</TableCell>
                      <TableCell className="tabular-nums">{fmt.dateTime(u.lastLoginAt)}</TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={t("users.actionsFor", { name: u.fullName })}
                              >
                                <MoreHorizontalIcon aria-hidden />
                              </Button>
                            }
                          />
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setRoleUser(u)}>
                              {t("users.changeRole")}
                            </DropdownMenuItem>
                            {u.deviceBound ? (
                              <DropdownMenuItem
                                onClick={() => setPending({ kind: "resetDevice", user: u })}
                              >
                                {t("users.resetDevice")}
                              </DropdownMenuItem>
                            ) : null}
                            {u.id !== me?.id && u.status !== "disabled" ? (
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => setPending({ kind: "disable", user: u })}
                              >
                                {t("users.disable")}
                              </DropdownMenuItem>
                            ) : null}
                            {u.status === "disabled" ? (
                              <DropdownMenuItem
                                onClick={() => setPending({ kind: "enable", user: u })}
                              >
                                {t("users.enable")}
                              </DropdownMenuItem>
                            ) : null}
                          </DropdownMenuContent>
                        </DropdownMenu>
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

      <InviteUserDialog open={inviteOpen} onOpenChange={setInviteOpen} onSaved={reload} />
      <RoleDialog
        user={roleUser}
        open={roleUser !== null}
        onOpenChange={(o) => !o && setRoleUser(null)}
        onSaved={reload}
      />
      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(o) => !o && setPending(null)}
        title={pending ? t(`users.${pending.kind}Title`, { name: pending.user.fullName }) : ""}
        description={pending ? t(`users.${pending.kind}Body`) : ""}
        destructive={pending?.kind === "disable"}
        confirmLabel={pending ? t(`users.${pending.kind}`) : undefined}
        onConfirm={runPending}
      />
    </>
  );
}
