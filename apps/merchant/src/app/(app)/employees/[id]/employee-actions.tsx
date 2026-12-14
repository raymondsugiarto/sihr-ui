"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import { TENANT_ROLES, type EmployeeDetailOutput, type TenantRole } from "@hr/api/merchant";
import { isCivilDate } from "@hr/core/dates";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Checkbox } from "@hr/ui/components/checkbox";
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
import { Label } from "@hr/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { useAuth } from "@/components/auth-provider";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";

interface DialogBaseProps {
  employee: EmployeeDetailOutput;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}

/** FR-2.6: invite the employee to activate an account (role defaults to employee). */
export function InviteEmployeeDialog({ employee, open, onOpenChange, onDone }: DialogBaseProps) {
  const t = useT();
  const fmt = useFormat();
  const { can } = useAuth();
  const roles = TENANT_ROLES.filter(
    (r) => can("employee.invitePrivileged") || (r !== "tenant_admin" && r !== "hr"),
  );
  const [role, setRole] = React.useState<TenantRole>("employee");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setRole((employee.account?.role as TenantRole | undefined) ?? "employee");
      setError(null);
    }
  }, [open, employee.account]);

  async function invite() {
    setBusy(true);
    setError(null);
    try {
      const out = await api.employees.invite(employee.id, { role });
      toast.success(
        t("users.invited", { email: out.user.email, date: fmt.dateTime(out.expiresAt) }),
      );
      onOpenChange(false);
      onDone();
    } catch (err) {
      setError(errorMessage(err, t("employees.inviteFailed")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("employees.inviteTitle", { name: employee.fullName })}</DialogTitle>
          <DialogDescription>
            {employee.email
              ? t("employees.inviteDescription", { email: employee.email })
              : t("employees.inviteNeedsEmail")}
          </DialogDescription>
        </DialogHeader>
        <FormField id="invite-role" label={t("users.role")}>
          <NativeSelect
            className="w-full"
            value={role}
            onChange={(e) => setRole(e.target.value as TenantRole)}
          >
            {roles.map((r) => (
              <NativeSelectOption key={r} value={r}>
                {t(`role.${r}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </FormField>
        <FieldError role="alert">{error}</FieldError>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button onClick={invite} disabled={busy || !employee.email}>
            {busy ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
            {t("users.sendInvite")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** FR-2.6: revoke access; optionally terminate (status + termination date). */
export function DeactivateEmployeeDialog({
  employee,
  open,
  onOpenChange,
  onDone,
}: DialogBaseProps) {
  const t = useT();
  const fmt = useFormat();
  const [terminate, setTerminate] = React.useState(false);
  const [date, setDate] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setTerminate(false);
      setDate(fmt.today());
      setError(null);
    }
  }, [open, fmt]);

  async function submit() {
    if (terminate && !isCivilDate(date)) {
      setError(t("employees.terminationDateRequired"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.employees.deactivate(
        employee.id,
        terminate ? { terminate, terminationDate: date } : { terminate: false },
      );
      toast.success(
        terminate
          ? t("employees.terminated", { name: employee.fullName })
          : t("employees.deactivated", { name: employee.fullName }),
      );
      onOpenChange(false);
      onDone();
    } catch (err) {
      setError(errorMessage(err, t("common.actionFailed")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("employees.deactivateTitle", { name: employee.fullName })}</DialogTitle>
          <DialogDescription>{t("employees.deactivateDescription")}</DialogDescription>
        </DialogHeader>
        <Label className="flex min-h-10 items-center gap-2">
          <Checkbox checked={terminate} onCheckedChange={(c) => setTerminate(c === true)} />
          {t("employees.alsoTerminate")}
        </Label>
        {terminate ? (
          <FormField id="termination-date" label={t("employees.terminationDate")}>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </FormField>
        ) : null}
        <FieldError role="alert">{error}</FieldError>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button variant="destructive" onClick={submit} disabled={busy}>
            {busy ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
            {terminate ? t("employees.terminate") : t("employees.deactivate")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
