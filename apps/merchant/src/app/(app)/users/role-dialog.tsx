"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import { TENANT_ROLES, type TenantRole, type UserOutput } from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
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
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";

interface RoleDialogProps {
  user: UserOutput | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function RoleDialog({ user, open, onOpenChange, onSaved }: RoleDialogProps) {
  const t = useT();
  const { user: me, reload: reloadMe } = useAuth();
  const [role, setRole] = React.useState<TenantRole>("employee");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open && user) {
      setRole(user.role);
      setError(null);
    }
  }, [open, user]);

  async function save() {
    if (!user) return;
    setBusy(true);
    setError(null);
    try {
      await api.users.updateRole(user.id, { role });
      toast.success(t("users.roleChanged", { name: user.fullName, role: t(`role.${role}`) }));
      onOpenChange(false);
      onSaved();
      if (user.id === me?.id) await reloadMe();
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
          <DialogTitle>{t("users.changeRole")}</DialogTitle>
          <DialogDescription>{user ? `${user.fullName} · ${user.email}` : null}</DialogDescription>
        </DialogHeader>
        <FormField id="user-role" label={t("users.role")}>
          <NativeSelect
            className="w-full"
            value={role}
            onChange={(e) => setRole(e.target.value as TenantRole)}
          >
            {TENANT_ROLES.map((r) => (
              <NativeSelectOption key={r} value={r}>
                {t(`role.${r}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </FormField>
        <p className="text-caption text-text-muted">{t("users.roleHint")}</p>
        <FieldError role="alert">{error}</FieldError>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button onClick={save} disabled={busy || role === user?.role}>
            {busy ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
            {t("common.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
