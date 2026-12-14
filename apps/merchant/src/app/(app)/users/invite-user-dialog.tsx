"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { TENANT_ROLES } from "@hr/api/merchant";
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
import { Input } from "@hr/ui/components/input";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";
import { inviteUserSchema } from "@/lib/schemas";

type Values = z.infer<typeof inviteUserSchema>;

interface InviteUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function InviteUserDialog({ open, onOpenChange, onSaved }: InviteUserDialogProps) {
  const t = useT();
  const fmt = useFormat();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(inviteUserSchema),
    defaultValues: { fullName: "", email: "", role: "hr" },
  });

  React.useEffect(() => {
    if (!open) return;
    reset({ fullName: "", email: "", role: "hr" });
    setServerError(null);
  }, [open, reset]);

  async function onSubmit(values: Values) {
    setServerError(null);
    try {
      const out = await api.users.invite(values);
      toast.success(
        t("users.invited", { email: out.user.email, date: fmt.dateTime(out.expiresAt) }),
      );
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["fullName", "email", "role"],
          conflictField: "email",
          fallback: t("users.inviteFailed"),
        }),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("users.invite")}</DialogTitle>
          <DialogDescription>{t("users.inviteDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <FormField
            id="invite-fullName"
            label={t("common.fullName")}
            error={errors.fullName?.message}
            required
          >
            <Input autoComplete="off" {...register("fullName")} />
          </FormField>
          <FormField
            id="invite-email"
            label={t("auth.email")}
            error={errors.email?.message}
            required
          >
            <Input type="email" autoComplete="off" {...register("email")} />
          </FormField>
          <FormField id="invite-role" label={t("users.role")} error={errors.role?.message} required>
            <NativeSelect className="w-full" {...register("role")}>
              {TENANT_ROLES.map((r) => (
                <NativeSelectOption key={r} value={r}>
                  {t(`role.${r}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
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
              {t("users.sendInvite")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
