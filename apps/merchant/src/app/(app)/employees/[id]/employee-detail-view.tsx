"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { MailIcon, PencilIcon, Trash2Icon, UserXIcon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import type { EmployeeDetailOutput } from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@hr/ui/components/card";
import { ConfirmDialog } from "@hr/ui/components/confirm-dialog";
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@hr/ui/components/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@hr/ui/components/tabs";
import { useApiResource } from "@hr/ui/hooks/use-api";
import { AuditLogList } from "@/components/audit-log-list";
import { useAuth } from "@/components/auth-provider";
import { EmployeeStatusBadge } from "@/components/status-badges";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";
import { DeactivateEmployeeDialog, InviteEmployeeDialog } from "./employee-actions";
import { EmployeeDocuments } from "./employee-documents";
import { EmployeePhoto } from "./employee-photo";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-small text-text-muted">{label}</dt>
      <dd className="pt-1 break-words">{children || "—"}</dd>
    </div>
  );
}

function Overview({ e }: { e: EmployeeDetailOutput }) {
  const t = useT();
  const fmt = useFormat();
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>{t("employees.personal")}</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Field label={t("auth.email")}>{e.email}</Field>
            <Field label={t("company.phone")}>{e.phone}</Field>
            <Field label={t("employees.gender")}>{e.gender ? t(`gender.${e.gender}`) : ""}</Field>
            <Field label={t("employees.birthDate")}>
              {e.birthDate ? fmt.date(e.birthDate) : ""}
            </Field>
            <div className="sm:col-span-2">
              <Field label={t("company.address")}>{e.address}</Field>
            </div>
            <div className="sm:col-span-2">
              <Field label={t("employees.emergencyContact")}>
                {e.emergencyContact.name
                  ? `${e.emergencyContact.name}${e.emergencyContact.relation ? ` (${e.emergencyContact.relation})` : ""} · ${e.emergencyContact.phone || "—"}`
                  : ""}
              </Field>
            </div>
          </dl>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("employees.employment")}</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Field label={t("employees.department")}>{e.department?.name}</Field>
            <Field label={t("employees.position")}>{e.position?.name}</Field>
            <Field label={t("employees.manager")}>
              {e.manager ? (
                <Link
                  href={`/employees/${e.manager.id}`}
                  className="text-primary underline-offset-4 hover:underline"
                >
                  {e.manager.name}
                </Link>
              ) : (
                ""
              )}
            </Field>
            <Field label={t("employees.employmentType")}>
              {t(`employmentType.${e.employmentType}`)}
            </Field>
            <Field label={t("employees.joinDate")}>{fmt.date(e.joinDate)}</Field>
            <Field label={t("employees.terminationDate")}>
              {e.terminationDate ? fmt.date(e.terminationDate) : ""}
            </Field>
            <div className="sm:col-span-2">
              <Field label={t("employees.workLocations")}>
                {e.workLocations.length > 0 ? (
                  <span className="flex flex-wrap gap-1">
                    {e.workLocations.map((w) => (
                      <Badge
                        key={w.id}
                        variant={w.id === e.primaryWorkLocationId ? "default" : "outline"}
                      >
                        {w.name}
                        {w.id === e.primaryWorkLocationId ? ` · ${t("employees.primary")}` : ""}
                      </Badge>
                    ))}
                  </span>
                ) : (
                  ""
                )}
              </Field>
            </div>
            <Field label={t("employees.account")}>
              {e.account
                ? `${t(`role.${e.account.role}`)} · ${e.account.status}`
                : t("employees.noAccount")}
            </Field>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}

export function EmployeeDetailView() {
  const t = useT();
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { can } = useAuth();
  const canWrite = can("employee.write");
  const load = React.useCallback((signal: AbortSignal) => api.employees.get(id, signal), [id]);
  const { state, reload, setState } = useApiResource(load, t("employees.loadFailed"));
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [deactivateOpen, setDeactivateOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);

  if (state.kind === "loading") return <LoadingState rows={8} />;
  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;
  if (state.kind === "notFound") return <EmptyState title={t("employees.notFound")} />;
  if (state.kind === "error") return <ErrorState message={state.message} onRetry={reload} />;
  const e = state.data;

  async function doDelete() {
    try {
      await api.employees.remove(e.id);
      toast.success(t("employees.deleted", { name: e.fullName }));
      router.push("/employees");
    } catch (err) {
      toast.error(errorMessage(err, t("common.actionFailed")));
      throw err;
    }
  }

  const canInvite = canWrite && e.status !== "terminated" && e.account?.status !== "active";

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <EmployeePhoto
            employee={e}
            canUpload={canWrite}
            onUploaded={(out) => setState({ kind: "ok", data: { ...e, ...out } })}
          />
          <div className="min-w-0">
            <h1 className="text-h2 font-semibold">{e.fullName}</h1>
            <p className="text-body text-text-muted flex flex-wrap items-center gap-2">
              <span className="font-mono">{e.employeeNumber}</span>
              <EmployeeStatusBadge status={e.status} />
              {e.position ? <span>· {e.position.name}</span> : null}
            </p>
          </div>
        </div>
        {canWrite ? (
          <div className="flex flex-wrap gap-2">
            <Button
              nativeButton={false}
              variant="outline"
              render={<Link href={`/employees/${e.id}/edit`} />}
            >
              <PencilIcon aria-hidden /> {t("common.edit")}
            </Button>
            {canInvite ? (
              <Button variant="outline" onClick={() => setInviteOpen(true)}>
                <MailIcon aria-hidden />{" "}
                {e.account ? t("employees.resendInvite") : t("employees.invite")}
              </Button>
            ) : null}
            {e.status !== "terminated" ? (
              <Button variant="outline" onClick={() => setDeactivateOpen(true)}>
                <UserXIcon aria-hidden /> {t("employees.deactivate")}
              </Button>
            ) : null}
            <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
              <Trash2Icon aria-hidden /> {t("common.delete")}
            </Button>
          </div>
        ) : null}
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">{t("employees.tabOverview")}</TabsTrigger>
          {can("employee.documents") ? (
            <TabsTrigger value="documents">{t("employees.tabDocuments")}</TabsTrigger>
          ) : null}
          {can("audit.read") ? (
            <TabsTrigger value="history">{t("employees.tabHistory")}</TabsTrigger>
          ) : null}
        </TabsList>
        <TabsContent value="overview" className="pt-4">
          <Overview e={e} />
        </TabsContent>
        {can("employee.documents") ? (
          <TabsContent value="documents" className="pt-4">
            <Card>
              <CardContent>
                <EmployeeDocuments employeeId={e.id} />
              </CardContent>
            </Card>
          </TabsContent>
        ) : null}
        {can("audit.read") ? (
          <TabsContent value="history" className="pt-4">
            <Card>
              <CardContent>
                <AuditLogList entityType="employee" entityId={e.id} />
              </CardContent>
            </Card>
          </TabsContent>
        ) : null}
      </Tabs>

      <InviteEmployeeDialog
        employee={e}
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        onDone={reload}
      />
      <DeactivateEmployeeDialog
        employee={e}
        open={deactivateOpen}
        onOpenChange={setDeactivateOpen}
        onDone={reload}
      />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={t("employees.deleteTitle", { name: e.fullName })}
        description={t("employees.deleteBody")}
        confirmLabel={t("common.delete")}
        destructive
        onConfirm={doDelete}
      />
    </>
  );
}
