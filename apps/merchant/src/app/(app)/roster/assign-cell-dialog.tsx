"use client";

import * as React from "react";
import { Loader2Icon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import type { AssignmentOutput, AssignmentType, ChangeOutput, ShiftOutput } from "@hr/api/merchant";
import { useI18n } from "@hr/core/i18n";
import { formatCivilDate, formatMinutes } from "@hr/core/format";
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
import { Label } from "@hr/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
import { ShiftLabel } from "@/components/roster/shift-chip";
import { AssignmentStatusBadge } from "@/components/status-badges";
import { api } from "@/lib/api";

export interface CellTarget {
  employeeId: string;
  employeeName: string;
  date: string;
  holidayName?: string;
  current: AssignmentOutput | null;
}

interface AssignCellDialogProps {
  target: CellTarget | null;
  shifts: ShiftOutput[];
  onOpenChange: (open: boolean) => void;
  /** Called with the write result (warnings) or `null` after a delete. */
  onChanged: (result: ChangeOutput | null, target: CellTarget) => void;
}

/** Assign a shift / day off / holiday to one employee-date (replaces the existing one). */
export function AssignCellDialog({
  target,
  shifts,
  onOpenChange,
  onChanged,
}: AssignCellDialogProps) {
  const { t, locale } = useI18n();
  const [type, setType] = React.useState<AssignmentType>("shift");
  const [shiftId, setShiftId] = React.useState("");
  const [note, setNote] = React.useState("");
  const [busy, setBusy] = React.useState<"save" | "delete" | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const activeShifts = shifts.filter((s) => s.isActive || s.id === target?.current?.shiftId);

  React.useEffect(() => {
    if (!target) return;
    setType(target.current?.type ?? (target.holidayName ? "holiday" : "shift"));
    setShiftId(target.current?.shiftId ?? activeShifts[0]?.id ?? "");
    setNote(target.current?.note ?? "");
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  const selectedShift = shifts.find((s) => s.id === shiftId);

  async function save() {
    if (!target) return;
    if (type === "shift" && !shiftId) {
      setError(t("roster.pickShift"));
      return;
    }
    setBusy("save");
    setError(null);
    try {
      const res = await api.roster.assign({
        employeeId: target.employeeId,
        date: target.date,
        type,
        shiftId: type === "shift" ? shiftId : undefined,
        note: note.trim() || undefined,
      });
      toast.success(
        res.warnings.length > 0
          ? t("roster.savedWithWarnings", { count: res.warnings.length })
          : t("roster.saved"),
      );
      onChanged(res, target);
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err, t("roster.saveFailed")));
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    if (!target?.current) return;
    setBusy("delete");
    setError(null);
    try {
      await api.roster.remove(target.current.id);
      toast.success(t("roster.cleared"));
      onChanged(null, target);
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err, t("roster.saveFailed")));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Dialog open={target !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{target?.employeeName}</DialogTitle>
          <DialogDescription>
            {target ? formatCivilDate(target.date, locale, "long") : null}
            {target?.holidayName
              ? ` · ${t("roster.publicHoliday", { name: target.holidayName })}`
              : null}
          </DialogDescription>
        </DialogHeader>
        {target?.current ? (
          <div className="text-small flex items-center gap-2">
            <span className="text-text-muted">{t("roster.current")}</span>
            <AssignmentStatusBadge status={target.current.status} />
            {target.current.status === "published" ? (
              <span className="text-caption text-text-muted">{t("roster.publishedEditHint")}</span>
            ) : null}
          </div>
        ) : null}
        <fieldset className="flex flex-col gap-2">
          <legend className="pb-2 text-sm font-medium">{t("roster.assignmentType")}</legend>
          <div className="flex flex-wrap gap-2">
            {(["shift", "day_off", "holiday"] as const).map((ty) => (
              <Label
                key={ty}
                className="has-checked:border-primary has-checked:bg-primary/5 flex min-h-10 items-center gap-2 rounded-md border px-3"
              >
                <input
                  type="radio"
                  name="assignment-type"
                  value={ty}
                  checked={type === ty}
                  onChange={() => setType(ty)}
                  className="accent-primary size-4"
                />
                {ty === "shift"
                  ? t("roster.shift")
                  : ty === "day_off"
                    ? t("roster.dayOff")
                    : t("roster.holiday")}
              </Label>
            ))}
          </div>
        </fieldset>
        {type === "shift" ? (
          <FormField id="cell-shift" label={t("roster.shift")} required>
            <NativeSelect
              className="w-full"
              value={shiftId}
              onChange={(e) => setShiftId(e.target.value)}
            >
              {activeShifts.length === 0 ? (
                <NativeSelectOption value="">{t("roster.noShifts")}</NativeSelectOption>
              ) : null}
              {activeShifts.map((s) => (
                <NativeSelectOption key={s.id} value={s.id}>
                  {s.code} · {s.name} ({s.startTime}–{s.endTime}
                  {s.crossesMidnight ? " +1" : ""})
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
        ) : null}
        {type === "shift" && selectedShift ? (
          <p className="text-small">
            <ShiftLabel shift={selectedShift} /> ·{" "}
            {t("roster.workTime", { time: formatMinutes(selectedShift.workMinutes) })}
          </p>
        ) : null}
        <FormField id="cell-note" label={t("roster.note")}>
          <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
        </FormField>
        <FieldError role="alert">{error}</FieldError>
        <DialogFooter className="sm:justify-between">
          {target?.current ? (
            <Button variant="destructive" onClick={remove} disabled={busy !== null}>
              {busy === "delete" ? (
                <Loader2Icon aria-hidden className="animate-spin" />
              ) : (
                <Trash2Icon aria-hidden />
              )}
              {t("roster.clear")}
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy !== null}>
              {t("common.cancel")}
            </Button>
            <Button onClick={save} disabled={busy !== null}>
              {busy === "save" ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
              {t("common.save")}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
