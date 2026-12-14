import * as React from "react";
import { FieldError } from "@hr/ui/components/field-error";
import { Label } from "@hr/ui/components/label";
import { cn } from "@hr/ui/lib/utils";

interface FormFieldProps {
  /** id of the control; the label, hint and error are wired to it. */
  id: string;
  label: React.ReactNode;
  error?: string;
  hint?: React.ReactNode;
  required?: boolean;
  className?: string;
  /** A single control element (Input, Textarea, NativeSelect, ...). */
  children: React.ReactElement<Record<string, unknown>>;
}

/**
 * `<Label htmlFor>` + control + `<FieldError>`, with `id`, `aria-invalid` and `aria-describedby`
 * set on the control so every form field is accessible the same way.
 */
export function FormField({
  id,
  label,
  error,
  hint,
  required,
  className,
  children,
}: FormFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  const control = React.cloneElement(children, {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    "aria-required": required || undefined,
  });
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Label htmlFor={id}>
        {label}
        {required ? (
          <span aria-hidden className="text-danger">
            *
          </span>
        ) : null}
      </Label>
      {control}
      {hint ? (
        <p id={hintId} className="text-caption text-text-muted">
          {hint}
        </p>
      ) : null}
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}
