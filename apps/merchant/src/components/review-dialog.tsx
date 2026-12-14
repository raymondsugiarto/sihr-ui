"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon } from "lucide-react";
import { errorMessage } from "@hr/api/core";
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
import { Textarea } from "@hr/ui/components/textarea";
import { approveNoteSchema, cancelNoteSchema, rejectNoteSchema } from "@/lib/schemas";

export type ReviewMode = "approve" | "reject" | "cancel";

interface ReviewDialogProps {
  mode: ReviewMode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Throws to keep the dialog open (the error is shown inline). */
  onSubmit: (note: string) => Promise<void>;
  /** Defaults to true for reject only (cancel: set when the note is mandatory). */
  noteRequired?: boolean;
  /** Overrides the note label and the submit button label (cancel flows). */
  noteLabel?: React.ReactNode;
  confirmLabel?: React.ReactNode;
}

/** Approve (optional note) / reject (mandatory note, FR-3.4) an attendance event or correction. */
export function ReviewDialog({
  mode,
  open,
  onOpenChange,
  title,
  description,
  onSubmit,
  noteRequired,
  noteLabel,
  confirmLabel,
}: ReviewDialogProps) {
  const t = useT();
  const required = noteRequired ?? mode === "reject";
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<{ note: string }>({
    resolver: zodResolver(
      required ? (mode === "cancel" ? cancelNoteSchema : rejectNoteSchema) : approveNoteSchema,
    ),
    defaultValues: { note: "" },
  });

  React.useEffect(() => {
    if (open) {
      reset({ note: "" });
      setServerError(null);
    }
  }, [open, reset]);

  async function submit(values: { note: string }) {
    setServerError(null);
    try {
      await onSubmit(values.note.trim());
      onOpenChange(false);
    } catch (err) {
      setServerError(errorMessage(err, t("common.actionFailed")));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <form onSubmit={handleSubmit(submit)} noValidate className="flex flex-col gap-4">
          <FormField
            id="review-note"
            label={noteLabel ?? (required ? t("review.reasonRequired") : t("review.noteOptional"))}
            error={errors.note?.message}
            required={required}
          >
            <Textarea rows={3} {...register("note")} />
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
            <Button
              type="submit"
              variant={mode === "approve" ? "default" : "destructive"}
              disabled={isSubmitting}
            >
              {isSubmitting ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
              {confirmLabel ?? (mode === "reject" ? t("review.reject") : t("review.approve"))}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
