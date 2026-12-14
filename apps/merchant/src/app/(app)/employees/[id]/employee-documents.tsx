"use client";

import * as React from "react";
import { DownloadIcon, Loader2Icon, Trash2Icon, UploadIcon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage, saveDownload } from "@hr/api/core";
import { DOCUMENT_TYPES, type DocumentOutput, type DocumentType } from "@hr/api/merchant";
import { formatBytes } from "@hr/core/format";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { ConfirmDialog } from "@hr/ui/components/confirm-dialog";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";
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
import { useFormat } from "@/components/tenant-provider";
import { api } from "@/lib/api";

const MAX_DOC_BYTES = 10 * 1024 * 1024;

/** FR-2.7: ID card / contract / other documents (HR only). */
export function EmployeeDocuments({ employeeId }: { employeeId: string }) {
  const t = useT();
  const fmt = useFormat();
  const [docType, setDocType] = React.useState<DocumentType>("id_card");
  const [uploading, setUploading] = React.useState(false);
  const [deleting, setDeleting] = React.useState<DocumentOutput | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const load = React.useCallback(
    (signal: AbortSignal) => api.employees.listDocuments(employeeId, signal),
    [employeeId],
  );
  const { state, reload } = useApiList(load, t("documents.loadFailed"));

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > MAX_DOC_BYTES) {
      toast.error(t("documents.tooLarge"));
      return;
    }
    setUploading(true);
    try {
      await api.employees.uploadDocument(employeeId, docType, file);
      toast.success(t("documents.uploaded", { name: file.name }));
      reload();
    } catch (err) {
      toast.error(errorMessage(err, t("documents.uploadFailed")));
    } finally {
      setUploading(false);
    }
  }

  async function download(doc: DocumentOutput) {
    try {
      saveDownload(await api.employees.downloadDocument(employeeId, doc.id), doc.fileName);
    } catch (err) {
      toast.error(errorMessage(err, t("documents.downloadFailed")));
    }
  }

  async function doDelete() {
    if (!deleting) return;
    try {
      await api.employees.removeDocument(employeeId, deleting.id);
      toast.success(t("documents.deleted", { name: deleting.fileName }));
      reload();
    } catch (err) {
      toast.error(errorMessage(err, t("documents.deleteFailed")));
      throw err;
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <NativeSelect
          value={docType}
          onChange={(e) => setDocType(e.target.value as DocumentType)}
          aria-label={t("documents.type")}
        >
          {DOCUMENT_TYPES.map((d) => (
            <NativeSelectOption key={d} value={d}>
              {t(`documentType.${d}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <input
          ref={inputRef}
          type="file"
          className="sr-only"
          onChange={onFile}
          aria-label={t("documents.upload")}
        />
        <Button onClick={() => inputRef.current?.click()} disabled={uploading}>
          {uploading ? (
            <Loader2Icon aria-hidden className="animate-spin" />
          ) : (
            <UploadIcon aria-hidden />
          )}
          {t("documents.upload")}
        </Button>
      </div>
      {state.kind === "loading" ? (
        <LoadingState rows={3} />
      ) : state.kind === "forbidden" ? (
        <ForbiddenState message={state.message} />
      ) : state.kind === "error" ? (
        <ErrorState message={state.message} onRetry={reload} />
      ) : state.items.length === 0 ? (
        <EmptyState message={t("documents.empty")} />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("documents.file")}</TableHead>
              <TableHead>{t("documents.type")}</TableHead>
              <TableHead>{t("documents.size")}</TableHead>
              <TableHead>{t("documents.uploadedAt")}</TableHead>
              <TableHead className="w-28 text-right">
                <span className="sr-only">{t("common.actions")}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {state.items.map((d) => (
              <TableRow key={d.id}>
                <TableCell className="max-w-xs truncate font-medium">{d.fileName}</TableCell>
                <TableCell>{t(`documentType.${d.documentType}`)}</TableCell>
                <TableCell className="tabular-nums">{formatBytes(d.sizeBytes)}</TableCell>
                <TableCell className="tabular-nums">{fmt.dateTime(d.createdAt)}</TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("documents.downloadItem", { name: d.fileName })}
                    onClick={() => void download(d)}
                  >
                    <DownloadIcon aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("common.deleteItem", { name: d.fileName })}
                    onClick={() => setDeleting(d)}
                  >
                    <Trash2Icon aria-hidden />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t("documents.deleteTitle", { name: deleting?.fileName ?? "" })}
        description={t("documents.deleteBody")}
        confirmLabel={t("common.delete")}
        destructive
        onConfirm={doDelete}
      />
    </div>
  );
}
