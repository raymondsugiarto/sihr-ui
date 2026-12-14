/**
 * Wire types shared by both portals. They mirror the Go backend exactly:
 * internal/response (envelope), internal/apperror (codes, details), internal/pagination (lists)
 * and internal/authn (token pair).
 */

export type ApiCode =
  | "SUCCESS"
  | "BAD_REQUEST"
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "TOO_MANY_REQUESTS"
  | "SERVICE_UNAVAILABLE"
  | "INTERNAL_ERROR"
  // client-side only
  | "NETWORK_ERROR"
  | "ABORTED";

/** One entry of the envelope `errors` array; `field` is set for validation errors. */
/** Table exports (`?format=`): CSV, or an Excel workbook. */
export type ExportFormat = "csv" | "xlsx";

export interface ErrorDetail {
  field?: string;
  message: string;
}

/** `{code, message, errors[], data?, timestamp}` — every JSON response, success or error. */
export interface ApiResponse<T> {
  code: ApiCode;
  message: string;
  errors: ErrorDetail[];
  data?: T;
  timestamp: string;
}

/** `?page=1&pageSize=20` (backend default 20, max 100). */
export interface PaginationInput {
  page?: number;
  pageSize?: number;
}

export interface PaginationOutput {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

/** `data` of every list endpoint. */
export interface ListOutput<T> {
  items: T[];
  pagination: PaginationOutput;
}

/** authn.TokenOutput: returned by login, refresh and invite acceptance on both portals. */
export interface TokenOutput {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresAt: string;
  expiresInSeconds: number;
}

/** `PageSize` cap enforced by the backend pagination package. */
export const MAX_PAGE_SIZE = 100;
