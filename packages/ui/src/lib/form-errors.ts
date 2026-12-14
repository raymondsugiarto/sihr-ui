import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { ApiError, errorMessage } from "@hr/api/core";

interface ApplyOptions<T extends FieldValues> {
  /** Form fields that may receive a server field error (422 `errors[].field`). */
  fields: readonly Path<T>[];
  /** Field that receives a 409 CONFLICT message (unique code / email). */
  conflictField?: Path<T>;
  fallback: string;
}

/**
 * Applies a failed submit to a react-hook-form form:
 * 422 → per-field errors, 409 → the unique field, anything else → returned as the form-level
 * message (also returned for 422 details that do not map to a field).
 */
export function applyApiErrors<T extends FieldValues>(
  err: unknown,
  setError: UseFormSetError<T>,
  { fields, conflictField, fallback }: ApplyOptions<T>,
): string | null {
  if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
    const unmapped: string[] = [];
    for (const detail of err.errors) {
      const field = detail.field as Path<T> | undefined;
      if (field && fields.includes(field))
        setError(field, { type: "server", message: detail.message });
      else unmapped.push(detail.field ? `${detail.field}: ${detail.message}` : detail.message);
    }
    return unmapped.length > 0 ? unmapped.join("; ") : null;
  }
  if (err instanceof ApiError && err.code === "CONFLICT" && conflictField) {
    setError(conflictField, { type: "server", message: err.message });
    return null;
  }
  return errorMessage(err, fallback);
}
