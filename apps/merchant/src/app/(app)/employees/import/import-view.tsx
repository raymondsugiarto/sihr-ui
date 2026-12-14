"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2Icon, DownloadIcon, FileUpIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage, parseRowErrors, saveDownload, type RowError } from "@hr/api/core";
import { EMPLOYEE_CSV_COLUMNS, EMPLOYEE_CSV_REQUIRED, type ImportOutput } from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Button } from "@hr/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@hr/ui/components/card";
import { FieldError } from "@hr/ui/components/field-error";
import { PageHeader } from "@hr/ui/components/page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { invalidateMasterData } from "@/hooks/use-master-data";
import { api } from "@/lib/api";
import { employeeCsvTemplate, precheckEmployeeCsv, type CsvPrecheck } from "@/lib/csv";

const MAX_ROWS = 5000;

export function ImportView() {
  const t = useT();
  const [file, setFile] = React.useState<File | null>(null);
  const [check, setCheck] = React.useState<CsvPrecheck | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [result, setResult] = React.useState<ImportOutput | null>(null);
  const [rowErrors, setRowErrors] = React.useState<RowError[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    setFile(f);
    setResult(null);
    setRowErrors([]);
    setError(null);
    setCheck(f ? precheckEmployeeCsv(await f.text()) : null);
  }

  function downloadTemplate() {
    saveDownload(
      {
        blob: new Blob([employeeCsvTemplate()], { type: "text/csv" }),
        filename: "employees-template.csv",
        contentType: "text/csv",
      },
      "employees-template.csv",
    );
  }

  async function upload() {
    if (!file) return;
    setBusy(true);
    setError(null);
    setRowErrors([]);
    try {
      const out = await api.employees.importCsv(file);
      setResult(out);
      invalidateMasterData();
      toast.success(t("import.done", { created: out.created, updated: out.updated }));
    } catch (err) {
      if (err instanceof ApiError && err.code === "VALIDATION_ERROR" && err.errors.length > 0) {
        setRowErrors(parseRowErrors(err.errors));
        setError(t("import.rejected", { count: err.errors.length }));
      } else setError(errorMessage(err, t("import.failed")));
    } finally {
      setBusy(false);
    }
  }

  const blocking = check
    ? check.missingRequired.length > 0 || check.dataRows === 0 || check.dataRows > MAX_ROWS
    : true;

  return (
    <>
      <PageHeader
        title={t("import.title")}
        description={t("import.description")}
        actions={
          <Button nativeButton={false} variant="outline" render={<Link href="/employees" />}>
            {t("common.back")}
          </Button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t("import.upload")}</CardTitle>
            <CardDescription>{t("import.uploadHint", { max: MAX_ROWS })}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="hover:bg-muted/50 focus-within:ring-ring/50 flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-center focus-within:ring-3">
              <FileUpIcon aria-hidden className="text-text-muted size-8" />
              <span className="text-body font-medium">
                {file ? file.name : t("import.chooseFile")}
              </span>
              <input type="file" accept=".csv,text/csv" className="sr-only" onChange={onFile} />
            </label>
            {check ? (
              <div className="text-small space-y-1">
                <p>{t("import.rowsFound", { count: check.dataRows })}</p>
                {check.missingRequired.length > 0 ? (
                  <p className="text-danger">
                    {t("import.missingColumns", { columns: check.missingRequired.join(", ") })}
                  </p>
                ) : null}
                {check.unknownColumns.length > 0 ? (
                  <p className="text-text-muted">
                    {t("import.unknownColumns", { columns: check.unknownColumns.join(", ") })}
                  </p>
                ) : null}
                {check.dataRows > MAX_ROWS ? (
                  <p className="text-danger">{t("import.tooMany", { max: MAX_ROWS })}</p>
                ) : null}
              </div>
            ) : null}
            <FieldError role="alert">{error}</FieldError>
            <Button onClick={upload} disabled={!file || busy || blocking}>
              {busy ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
              {t("import.submit")}
            </Button>
            {result ? (
              <div
                role="status"
                className="bg-success/10 text-small text-success flex items-center gap-2 rounded-md px-3 py-2"
              >
                <CheckCircle2Icon aria-hidden className="size-4" />
                {t("import.summary", {
                  total: result.total,
                  created: result.created,
                  updated: result.updated,
                })}
              </div>
            ) : null}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t("import.format")}</CardTitle>
            <CardDescription>{t("import.formatHint")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-1">
              {EMPLOYEE_CSV_COLUMNS.map((c) => (
                <Badge
                  key={c}
                  variant={EMPLOYEE_CSV_REQUIRED.includes(c) ? "default" : "outline"}
                  className="font-mono"
                >
                  {c}
                </Badge>
              ))}
            </div>
            <p className="text-caption text-text-muted">{t("import.formatNotes")}</p>
            <Button variant="outline" onClick={downloadTemplate}>
              <DownloadIcon aria-hidden /> {t("import.template")}
            </Button>
          </CardContent>
        </Card>
      </div>

      {rowErrors.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>{t("import.errorsTitle")}</CardTitle>
            <CardDescription>{t("import.errorsHint")}</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-24">{t("import.row")}</TableHead>
                  <TableHead>{t("import.column")}</TableHead>
                  <TableHead>{t("import.problem")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rowErrors.map((r, i) => (
                  <TableRow key={`${r.row}-${r.column}-${i}`}>
                    <TableCell className="tabular-nums">{r.row ?? "—"}</TableCell>
                    <TableCell className="font-mono">{r.column}</TableCell>
                    <TableCell className="text-danger">{r.message}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
