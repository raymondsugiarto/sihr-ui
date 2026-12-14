"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Loader2Icon, ShieldOffIcon, UserPlusIcon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import { PLATFORM_ROLES, type PlatformRole, type UserOutput } from "@hr/api/platform";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent } from "@hr/ui/components/card";
import { ConfirmDialog } from "@hr/ui/components/confirm-dialog";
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
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import { formatInstant } from "@/lib/format";
import { platformUserSchema } from "@/lib/schemas";

type Values = z.infer<typeof platformUserSchema>;

function CreateUserDialog({
  open,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(platformUserSchema),
    defaultValues: { fullName: "", email: "", role: "support", password: "" },
  });

  React.useEffect(() => {
    if (open) {
      reset({ fullName: "", email: "", role: "support", password: "" });
      setServerError(null);
    }
  }, [open, reset]);

  async function onSubmit(v: Values) {
    setServerError(null);
    try {
      await api.users.create(v);
      toast.success(t("admin.users.created", { name: v.fullName }));
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["fullName", "email", "role", "password"],
          conflictField: "email",
          fallback: t("common.actionFailed"),
        }),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("admin.users.new")}</DialogTitle>
          <DialogDescription>{t("admin.users.description")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <FormField
            id="pu-name"
            label={t("common.fullName")}
            error={errors.fullName?.message}
            required
          >
            <Input autoComplete="off" {...register("fullName")} />
          </FormField>
          <FormField id="pu-email" label={t("auth.email")} error={errors.email?.message} required>
            <Input type="email" autoComplete="off" {...register("email")} />
          </FormField>
          <FormField id="pu-role" label={t("users.role")} error={errors.role?.message} required>
            <NativeSelect className="w-full" {...register("role")}>
              {PLATFORM_ROLES.map((r) => (
                <NativeSelectOption key={r} value={r}>
                  {t(`admin.role.${r}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            id="pu-password"
            label={t("auth.password")}
            error={errors.password?.message}
            hint={t("admin.users.passwordHint")}
            required
          >
            <Input type="password" autoComplete="new-password" {...register("password")} />
          </FormField>
          <FieldError role="alert">{serverError}</FieldError>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
              {t("common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function PlatformUsersView() {
  const { t, locale } = useI18n();
  const { user: me } = useAuth();
  const [page, setPage] = React.useState(1);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [resetting, setResetting] = React.useState<UserOutput | null>(null);
  const load = React.useCallback(
    (signal: AbortSignal) => api.users.list({ page, pageSize: 20 }, signal),
    [page],
  );
  const { state, reload } = useApiList(load, t("admin.users.loadFailed"));

  async function patch(
    u: UserOutput,
    input: { role?: PlatformRole; status?: "active" | "disabled" },
  ) {
    try {
      await api.users.update(u.id, input);
      toast.success(t("admin.users.updated", { name: u.fullName }));
      reload();
    } catch (err) {
      toast.error(errorMessage(err, t("common.actionFailed")));
    }
  }

  async function resetTwoFactor(u: UserOutput) {
    try {
      await api.users.resetTwoFactor(u.id);
      toast.success(t("admin.users.twoFactorReset", { name: u.fullName }));
      reload();
    } catch (err) {
      toast.error(errorMessage(err, t("common.actionFailed")));
      throw err; // keeps the confirmation open
    }
  }

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  return (
    <>
      <PageHeader
        title={t("admin.nav.users")}
        description={t("admin.users.description")}
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <UserPlusIcon aria-hidden /> {t("admin.users.new")}
          </Button>
        }
      />
      <Card>
        <CardContent className="space-y-4">
          {state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : state.items.length === 0 ? (
            <EmptyState message={t("admin.users.empty")} />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("common.name")}</TableHead>
                    <TableHead>{t("users.role")}</TableHead>
                    <TableHead>{t("common.status")}</TableHead>
                    <TableHead>{t("admin.users.twoFactor")}</TableHead>
                    <TableHead>{t("users.lastLogin")}</TableHead>
                    <TableHead className="text-right">{t("common.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.items.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell>
                        <div className="font-medium">{u.fullName}</div>
                        <div className="text-caption text-text-muted">{u.email}</div>
                      </TableCell>
                      <TableCell>
                        <NativeSelect
                          size="sm"
                          value={u.role}
                          disabled={u.id === me?.id}
                          aria-label={t("users.changeRole")}
                          onChange={(e) => void patch(u, { role: e.target.value as PlatformRole })}
                        >
                          {PLATFORM_ROLES.map((r) => (
                            <NativeSelectOption key={r} value={r}>
                              {t(`admin.role.${r}`)}
                            </NativeSelectOption>
                          ))}
                        </NativeSelect>
                      </TableCell>
                      <TableCell>
                        <Badge variant={u.status === "active" ? "success" : "secondary"}>
                          {t(`userStatus.${u.status}`)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={u.twoFactorEnabled ? "success" : "secondary"}>
                          {u.twoFactorEnabled
                            ? t("admin.users.twoFactorOn")
                            : t("admin.users.twoFactorOff")}
                        </Badge>
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {formatInstant(u.lastLoginAt, locale)}
                      </TableCell>
                      <TableCell className="space-x-2 text-right">
                        {u.id !== me?.id && u.twoFactorEnabled ? (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-10"
                            onClick={() => setResetting(u)}
                          >
                            <ShieldOffIcon aria-hidden /> {t("admin.users.resetTwoFactor")}
                          </Button>
                        ) : null}
                        {u.id !== me?.id ? (
                          <Button
                            variant={u.status === "active" ? "destructive" : "outline"}
                            size="sm"
                            className="h-10"
                            onClick={() =>
                              void patch(u, {
                                status: u.status === "active" ? "disabled" : "active",
                              })
                            }
                          >
                            {u.status === "active"
                              ? t("admin.users.disable")
                              : t("admin.users.enable")}
                          </Button>
                        ) : null}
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
      <CreateUserDialog open={createOpen} onOpenChange={setCreateOpen} onSaved={reload} />
      <ConfirmDialog
        open={resetting !== null}
        onOpenChange={(o) => !o && setResetting(null)}
        title={t("admin.users.resetTwoFactorTitle", { name: resetting?.fullName ?? "" })}
        description={t("admin.users.resetTwoFactorBody")}
        confirmLabel={t("admin.users.resetTwoFactor")}
        destructive
        onConfirm={() => (resetting ? resetTwoFactor(resetting) : undefined)}
      />
    </>
  );
}
