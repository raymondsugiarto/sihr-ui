"use client";

import * as React from "react";
import { CameraIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@hr/api/core";
import type { EmployeeOutput } from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Avatar, AvatarFallback, AvatarImage } from "@hr/ui/components/avatar";
import { Button } from "@hr/ui/components/button";
import { api } from "@/lib/api";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

interface EmployeePhotoProps {
  employee: EmployeeOutput;
  canUpload: boolean;
  onUploaded: (e: EmployeeOutput) => void;
}

/** The photo endpoint needs the bearer token, so it is fetched as a blob (no <img src=api>). */
export function EmployeePhoto({ employee, canUpload, onUploaded }: EmployeePhotoProps) {
  const t = useT();
  const [url, setUrl] = React.useState<string | null>(null);
  const [uploading, setUploading] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!employee.hasPhoto) {
      setUrl(null);
      return;
    }
    const ctrl = new AbortController();
    let objectUrl: string | null = null;
    api.employees
      .photo(employee.id, ctrl.signal)
      .then((f) => {
        objectUrl = URL.createObjectURL(f.blob);
        setUrl(objectUrl);
      })
      .catch(() => setUrl(null));
    return () => {
      ctrl.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [employee.id, employee.hasPhoto, employee.updatedAt]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error(t("employees.photoType"));
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      toast.error(t("employees.photoTooLarge"));
      return;
    }
    setUploading(true);
    try {
      onUploaded(await api.employees.setPhoto(employee.id, file));
      toast.success(t("employees.photoUpdated"));
    } catch (err) {
      toast.error(errorMessage(err, t("employees.photoFailed")));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <Avatar className="size-20">
        {url ? <AvatarImage src={url} alt={employee.fullName} /> : null}
        <AvatarFallback className="text-h3">{initials(employee.fullName)}</AvatarFallback>
      </Avatar>
      {canUpload ? (
        <>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={onFile}
            aria-label={t("employees.uploadPhoto")}
          />
          <Button
            variant="outline"
            size="sm"
            className="h-10"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? (
              <Loader2Icon aria-hidden className="animate-spin" />
            ) : (
              <CameraIcon aria-hidden />
            )}
            {t("employees.uploadPhoto")}
          </Button>
        </>
      ) : null}
    </div>
  );
}
