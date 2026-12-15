"use client";

import * as React from "react";
import { CheckCircle2Icon, Loader2Icon, UploadIcon, XCircleIcon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import type { TerImportOutput } from "@hr/api/merchant";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { FieldError } from "@hr/ui/components/field-error";
import { FormField } from "@hr/ui/components/form-field";
import { Input } from "@hr/ui/components/input";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { ColHead } from "@/components/payroll/payroll-parts";
import { api } from "@/lib/api";
import { validateTerImportInput } from "@/lib/statutory";
import { Count, Percent } from "./statutory-parts";

function Preview({ preview }: { preview: TerImportOutput }) {
  const { t } = useI18n();
  return (
    <div className="space-y-3" aria-live="polite">
      <p
        className={
          preview.valid
            ? "text-success flex items-center gap-2 font-medium"
            : "text-danger flex items-center gap-2 font-medium"
        }
      >
        {preview.valid ? (
          <CheckCircle2Icon aria-hidden className="size-5" />
        ) : (
          <XCircleIcon aria-hidden className="size-5" />
        )}
        {t(
          preview.valid
            ? "payroll.statutory.ter.previewValid"
            : "payroll.statutory.ter.previewInvalid",
          {
            count: preview.rowCount,
          },
        )}
      </p>
      {preview.categories.length > 0 ? (
        <Table>
          <TableCaption className="sr-only">
            {t("payroll.statutory.ter.previewCaption")}
          </TableCaption>
          <TableHeader>
            <TableRow>
              <ColHead>{t("payroll.statutory.col.category")}</ColHead>
              <ColHead numeric>{t("payroll.statutory.col.rows")}</ColHead>
              <ColHead numeric>{t("payroll.statutory.col.firstRate")}</ColHead>
              <ColHead numeric>{t("payroll.statutory.col.lastRate")}</ColHead>
              <ColHead numeric>{t("payroll.statutory.col.lastLower")}</ColHead>
              <ColHead>{t("common.status")}</ColHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {preview.categories.map((c) => (
              <TableRow key={c.category}>
                <TableCell scope="row" className="font-medium">
                  {c.category}
                </TableCell>
                <TableCell className="text-right">
                  <Count value={c.rowCount} />
                </TableCell>
                <TableCell className="text-right">
                  <Percent value={c.firstRatePercent} />
                </TableCell>
                <TableCell className="text-right">
                  <Percent value={c.lastRatePercent} />
                </TableCell>
                <TableCell className="text-right">
                  <Count value={c.lastLowerBound} />
                </TableCell>
                <TableCell>
                  {c.replaces ? (
                    <Badge variant="warning">{t("payroll.statutory.ter.replaces")}</Badge>
                  ) : (
                    <Badge variant="secondary">{t("payroll.statutory.ter.new")}</Badge>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}
      {preview.errors.length > 0 ? (
        <div className="space-y-1">
          <h4 className="font-medium">
            {t("payroll.statutory.ter.errors", { count: preview.errors.length })}
          </h4>
          <ul className="text-small border-danger/40 divide-y rounded-lg border">
            {preview.errors.map((e, i) => (
              <li key={`${e.line}:${e.field}:${i}`} className="px-3 py-2">
                <span className="font-medium tabular-nums">
                  {t("payroll.statutory.ter.line", { line: e.line })}
                </span>
                {e.field ? <span className="text-text-muted"> · {e.field}</span> : null}
                {": "}
                {e.message}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/**
 * TER table import: choose the CSV and the effective date, run the mandatory dry-run preview,
 * and only then confirm the import. Changing the file or date throws the preview away.
 */
export function TerImport({ onImported }: { onImported: () => void }) {
  const { t } = useI18n();
  const [file, setFile] = React.useState<File | null>(null);
  const [effectiveFrom, setEffectiveFrom] = React.useState("");
  const [preview, setPreview] = React.useState<TerImportOutput | null>(null);
  const [busy, setBusy] = React.useState<"preview" | "import" | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [inputKey, setInputKey] = React.useState(0);

  const invalid = validateTerImportInput(file, effectiveFrom);

  function change(next: { file?: File | null; effectiveFrom?: string }) {
    if (next.file !== undefined) setFile(next.file);
    if (next.effectiveFrom !== undefined) setEffectiveFrom(next.effectiveFrom);
    setPreview(null);
    setError(null);
  }

  async function run(dryRun: boolean) {
    if (!file || invalid) return;
    setBusy(dryRun ? "preview" : "import");
    setError(null);
    try {
      const out = await api.payroll.importStatutoryTer({ effectiveFrom, file }, dryRun);
      if (dryRun) setPreview(out);
      else {
        toast.success(t("payroll.statutory.ter.imported", { count: out.rowCount }));
        setPreview(null);
        setFile(null);
        setEffectiveFrom("");
        setInputKey((k) => k + 1);
        onImported();
      }
    } catch (err) {
      setError(errorMessage(err, t("payroll.statutory.ter.importFailed")));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("payroll.statutory.ter.importTitle")}</CardTitle>
        <CardDescription>{t("payroll.statutory.ter.importDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form
          noValidate
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            void run(true);
          }}
        >
          <FormField
            id="ter-file"
            label={t("payroll.statutory.ter.file")}
            hint={t("payroll.statutory.ter.fileHint")}
            required
          >
            <Input
              key={inputKey}
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => change({ file: e.target.files?.[0] ?? null })}
            />
          </FormField>
          <FormField
            id="ter-from"
            label={t("payroll.statutory.col.from")}
            hint={t("payroll.statutory.firstOfMonthHint")}
            error={
              effectiveFrom !== "" && invalid === "date"
                ? t("payroll.statutory.ter.dateInvalid")
                : undefined
            }
            required
          >
            <Input
              type="date"
              value={effectiveFrom}
              onChange={(e) => change({ effectiveFrom: e.target.value })}
            />
          </FormField>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button type="submit" variant="outline" disabled={invalid !== null || busy !== null}>
              {busy === "preview" ? (
                <Loader2Icon aria-hidden className="animate-spin" />
              ) : (
                <UploadIcon aria-hidden />
              )}
              {t("payroll.statutory.ter.preview")}
            </Button>
            {preview?.valid ? (
              <Button type="button" disabled={busy !== null} onClick={() => void run(false)}>
                {busy === "import" ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
                {t("payroll.statutory.ter.confirmImport")}
              </Button>
            ) : null}
          </div>
        </form>
        <FieldError role="alert">{error}</FieldError>
        {!preview ? (
          <p className="text-caption text-text-muted">{t("payroll.statutory.ter.previewFirst")}</p>
        ) : (
          <Preview preview={preview} />
        )}
      </CardContent>
    </Card>
  );
}
