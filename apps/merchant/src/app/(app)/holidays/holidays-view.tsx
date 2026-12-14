"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  Loader2Icon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import type { HolidayOutput } from "@hr/api/merchant";
import { formatCivilDate } from "@hr/core/format";
import { useI18n } from "@hr/core/i18n";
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
import { useApiList } from "@hr/ui/hooks/use-api";
import { applyApiErrors } from "@hr/ui/lib/form-errors";
import { useAuth } from "@/components/auth-provider";
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";
import { holidaySchema } from "@/lib/schemas";

type Values = z.infer<typeof holidaySchema>;

function HolidayDialog({
  holiday,
  defaultDate,
  open,
  onOpenChange,
  onSaved,
}: {
  holiday: HolidayOutput | null;
  defaultDate: string;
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
    resolver: zodResolver(holidaySchema),
    defaultValues: { date: "", name: "" },
  });

  React.useEffect(() => {
    if (!open) return;
    reset(holiday ? { date: holiday.date, name: holiday.name } : { date: defaultDate, name: "" });
    setServerError(null);
  }, [open, holiday, defaultDate, reset]);

  async function onSubmit(v: Values) {
    setServerError(null);
    try {
      if (holiday) await api.holidays.update(holiday.id, v);
      else await api.holidays.create(v);
      toast.success(
        holiday ? t("master.updated", { name: v.name }) : t("master.created", { name: v.name }),
      );
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setServerError(
        applyApiErrors(err, setError, {
          fields: ["date", "name"],
          conflictField: "date",
          fallback: t("master.saveFailed"),
        }),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{holiday ? t("holidays.edit") : t("holidays.new")}</DialogTitle>
          <DialogDescription>{t("holidays.formDescription")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <FormField id="hol-date" label={t("common.date")} error={errors.date?.message} required>
            <Input type="date" {...register("date")} />
          </FormField>
          <FormField id="hol-name" label={t("common.name")} error={errors.name?.message} required>
            <Input autoComplete="off" {...register("name")} />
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

/** FR-4.3 public holiday calendar per tenant. */
export function HolidaysView() {
  const { t, locale } = useI18n();
  const fmt = useFormat();
  const { can } = useAuth();
  const canWrite = can("holiday.write");
  const [year, setYear] = React.useState(0);
  const [editing, setEditing] = React.useState<HolidayOutput | null>(null);
  const [formOpen, setFormOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState<HolidayOutput | null>(null);

  React.useEffect(() => {
    setYear((y) => y || Number(fmt.today().slice(0, 4)));
  }, [fmt]);

  const load = React.useCallback(
    (signal: AbortSignal) =>
      year ? api.holidays.list({ year }, signal) : new Promise<never>(() => undefined),
    [year],
  );
  const { state, reload } = useApiList(load, t("common.loadFailed"));

  async function doDelete() {
    if (!deleting) return;
    try {
      await api.holidays.remove(deleting.id);
      toast.success(t("master.deleted", { name: deleting.name }));
      reload();
    } catch (err) {
      toast.error(errorMessage(err, t("master.deleteFailed")));
      throw err;
    }
  }

  if (state.kind === "forbidden") return <ForbiddenState message={state.message} />;

  const items =
    state.kind === "ok" ? [...state.items].sort((a, b) => a.date.localeCompare(b.date)) : [];
  const byMonth = new Map<string, HolidayOutput[]>();
  for (const h of items) {
    const k = h.date.slice(0, 7);
    byMonth.set(k, [...(byMonth.get(k) ?? []), h]);
  }

  return (
    <>
      <PageHeader
        title={t("nav.holidays")}
        description={t("holidays.description")}
        actions={
          canWrite ? (
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <PlusIcon aria-hidden /> {t("holidays.new")}
            </Button>
          ) : null
        }
      />
      <Card>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              aria-label={t("holidays.previousYear")}
              onClick={() => setYear(year - 1)}
              disabled={!year}
            >
              <ChevronLeftIcon aria-hidden />
            </Button>
            <h2 className="text-h3 w-20 text-center font-semibold tabular-nums">{year || "…"}</h2>
            <Button
              variant="outline"
              size="icon"
              aria-label={t("holidays.nextYear")}
              onClick={() => setYear(year + 1)}
              disabled={!year}
            >
              <ChevronRightIcon aria-hidden />
            </Button>
          </div>
          {state.kind === "loading" ? (
            <LoadingState />
          ) : state.kind === "error" ? (
            <ErrorState message={state.message} onRetry={reload} />
          ) : items.length === 0 ? (
            <EmptyState message={t("holidays.empty")} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("common.date")}</TableHead>
                  <TableHead>{t("common.name")}</TableHead>
                  {canWrite ? (
                    <TableHead className="w-28 text-right">
                      <span className="sr-only">{t("common.actions")}</span>
                    </TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...byMonth.entries()].flatMap(([, list]) =>
                  list.map((h) => (
                    <TableRow key={h.id}>
                      <TableCell className="tabular-nums">
                        {formatCivilDate(h.date, locale, "long")}
                      </TableCell>
                      <TableCell className="font-medium">{h.name}</TableCell>
                      {canWrite ? (
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t("common.editItem", { name: h.name })}
                            onClick={() => {
                              setEditing(h);
                              setFormOpen(true);
                            }}
                          >
                            <PencilIcon aria-hidden />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t("common.deleteItem", { name: h.name })}
                            onClick={() => setDeleting(h)}
                          >
                            <Trash2Icon aria-hidden />
                          </Button>
                        </TableCell>
                      ) : null}
                    </TableRow>
                  )),
                )}
              </TableBody>
            </Table>
          )}
          <p className="text-caption text-text-muted">{t("holidays.rosterHint")}</p>
        </CardContent>
      </Card>
      <HolidayDialog
        holiday={editing}
        defaultDate={year ? `${year}-01-01` : ""}
        open={formOpen}
        onOpenChange={setFormOpen}
        onSaved={reload}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t("master.deleteTitle", { name: deleting?.name ?? "" })}
        description={t("holidays.deleteBody")}
        confirmLabel={t("common.delete")}
        destructive
        onConfirm={doDelete}
      />
    </>
  );
}
