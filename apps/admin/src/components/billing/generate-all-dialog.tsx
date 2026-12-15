"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import type { GenerateAllOutput, GenerateResult } from "@hr/api/platform";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Money } from "@hr/ui/components/billing/invoice-parts";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { api } from "@/lib/api";

const TONE: Record<GenerateResult, "success" | "info" | "secondary" | "destructive"> = {
  created: "success",
  would_create: "info",
  skipped: "secondary",
  failed: "destructive",
};

interface GenerateAllDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called after drafts were created. */
  onDone: () => void;
}

/** Bulk generation: a dry run lists what would happen; only then can the drafts be created. */
export function GenerateAllDialog({ open, onOpenChange, onDone }: GenerateAllDialogProps) {
  const { t } = useI18n();
  const [periodStart, setPeriodStart] = React.useState("");
  const [preview, setPreview] = React.useState<GenerateAllOutput | null>(null);
  const [result, setResult] = React.useState<GenerateAllOutput | null>(null);
  const [busy, setBusy] = React.useState<"preview" | "create" | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setPeriodStart("");
    setPreview(null);
    setResult(null);
    setError(null);
  }, [open]);

  const input = { periodStart: periodStart || undefined };
  const shown = result ?? preview;

  async function run(dryRun: boolean) {
    setBusy(dryRun ? "preview" : "create");
    setError(null);
    try {
      const out = await api.billing.invoices.generateAll(input, dryRun);
      if (dryRun) setPreview(out);
      else {
        setResult(out);
        toast.success(
          t("admin.billing.generateAll.summaryDone", {
            created: out.created,
            skipped: out.skipped,
            failed: out.failed,
          }),
        );
        onDone();
      }
    } catch (err) {
      setError(errorMessage(err, t("admin.billing.generateAll.failed")));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => busy === null && onOpenChange(o)}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t("admin.billing.generateAll.title")}</DialogTitle>
          <DialogDescription>{t("admin.billing.generateAll.description")}</DialogDescription>
        </DialogHeader>
        <FormField
          id="gen-all-start"
          label={t("admin.billing.generateAll.periodStart")}
          hint={t("admin.billing.generateAll.periodStartHint")}
        >
          <Input
            type="date"
            value={periodStart}
            disabled={result !== null}
            onChange={(e) => {
              setPeriodStart(e.target.value);
              setPreview(null);
              setError(null);
            }}
          />
        </FormField>
        {shown ? (
          <section className="grid gap-3" aria-live="polite">
            <p className="text-body font-medium">
              {t(
                result
                  ? "admin.billing.generateAll.summaryDone"
                  : "admin.billing.generateAll.summaryPreview",
                { created: shown.created, skipped: shown.skipped, failed: shown.failed },
              )}
            </p>
            {shown.items.length === 0 ? (
              <p className="text-small text-text-muted">{t("admin.billing.generateAll.nothing")}</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("admin.billing.manual.tenant")}</TableHead>
                    <TableHead>{t("common.status")}</TableHead>
                    <TableHead className="text-right">{t("billing.total")}</TableHead>
                    <TableHead>{t("admin.billing.generateAll.reason")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shown.items.map((it) => (
                    <TableRow key={it.tenantId}>
                      <TableCell className="font-mono">{it.tenantCode}</TableCell>
                      <TableCell>
                        <Badge variant={TONE[it.result]}>
                          {t(`admin.billing.generateAll.result.${it.result}`)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {it.invoice ? <Money value={it.invoice.total} /> : "—"}
                      </TableCell>
                      <TableCell className="whitespace-normal">{it.reason || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </section>
        ) : null}
        <FieldError role="alert">{error}</FieldError>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy !== null}>
            {t("common.back")}
          </Button>
          {result ? null : (
            <>
              <Button variant="outline" onClick={() => void run(true)} disabled={busy !== null}>
                {busy === "preview" ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
                {t("admin.billing.generateAll.preview")}
              </Button>
              <Button
                onClick={() => void run(false)}
                disabled={!preview || wouldCreate(preview) === 0 || busy !== null}
              >
                {busy === "create" ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
                {t("admin.billing.generateAll.confirm", {
                  count: preview ? wouldCreate(preview) : 0,
                })}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** How many drafts a dry run would create (the backend counts them in `created` on a dry run too). */
export function wouldCreate(out: GenerateAllOutput): number {
  return out.created;
}
