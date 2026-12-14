import type { DownloadResult } from "./client";

/** Triggers a browser download for a file fetched with `client.download`. */
export function saveDownload(file: DownloadResult, fallbackName: string): void {
  const url = URL.createObjectURL(file.blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.filename ?? fallbackName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
