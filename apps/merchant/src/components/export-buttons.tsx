"use client";

import * as React from "react";
import { DownloadIcon, Loader2Icon } from "lucide-react";
import type { ExportFormat } from "@hr/api/core";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";

/**
 * "Export CSV" and "Export Excel" side by side. The caller runs the download and reports its own
 * errors; this only keeps the buttons disabled while one export is running.
 */
export function ExportButtons({
  onExport,
  disabled,
}: {
  onExport: (format: ExportFormat) => Promise<void>;
  disabled?: boolean;
}) {
  const t = useT();
  const [busy, setBusy] = React.useState<ExportFormat | null>(null);

  async function run(format: ExportFormat) {
    setBusy(format);
    try {
      await onExport(format);
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      {(["csv", "xlsx"] as const).map((format) => (
        <Button
          key={format}
          variant="outline"
          onClick={() => void run(format)}
          disabled={disabled || busy !== null}
        >
          {busy === format ? (
            <Loader2Icon aria-hidden className="animate-spin" />
          ) : (
            <DownloadIcon aria-hidden />
          )}
          {format === "csv" ? t("common.exportCsv") : t("common.exportExcel")}
        </Button>
      ))}
    </>
  );
}
