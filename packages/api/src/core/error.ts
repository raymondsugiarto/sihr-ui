import type { ApiCode, ErrorDetail } from "./types";

/** Every failed call (HTTP error, non-SUCCESS envelope, network, abort) throws an ApiError. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiCode,
    message: string,
    readonly errors: ErrorDetail[] = [],
    /** From the X-Request-ID response header (quote it in support requests). */
    readonly requestId?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }

  /** Field errors keyed by field path (e.g. `emergencyContact.phone`), ready for `setError`. */
  get fieldMap(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const e of this.errors) {
      if (e.field && !(e.field in out)) out[e.field] = e.message;
    }
    return out;
  }

  get isAborted(): boolean {
    return this.code === "ABORTED";
  }
}

export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError;
}

/** Message safe to show to the user. */
export function errorMessage(err: unknown, fallback = "Something went wrong."): string {
  if (err instanceof ApiError) {
    if (err.code === "VALIDATION_ERROR" && err.errors.length > 0) {
      const first = err.errors[0];
      if (first) return first.field ? `${first.field} ${first.message}` : first.message;
    }
    return err.message || fallback;
  }
  return fallback;
}

/**
 * The backend refuses every merchant request of a suspended / expired-trial / terminated tenant
 * with a 403 whose message names the company status (tenant/directory.go). There is no dedicated
 * error code, so the message is matched (see README "backend gaps").
 */
const TENANT_BLOCKED_RE =
  /company account is suspended|company's trial has ended|company account is no longer active/i;

export function isTenantBlockedError(err: unknown): err is ApiError {
  return err instanceof ApiError && err.status === 403 && TENANT_BLOCKED_RE.test(err.message);
}

/**
 * Splits CSV-import row errors (`field: "row 3: email"`) into row + column for the per-row table.
 */
export interface RowError {
  row: number | null;
  column: string;
  message: string;
}

export function parseRowErrors(errors: ErrorDetail[]): RowError[] {
  return errors
    .map((e) => {
      const m = /^row (\d+):\s*(.*)$/.exec(e.field ?? "");
      if (m) return { row: Number(m[1]), column: m[2] ?? "", message: e.message };
      return { row: null, column: e.field ?? "", message: e.message };
    })
    .sort((a, b) => (a.row ?? 0) - (b.row ?? 0));
}
