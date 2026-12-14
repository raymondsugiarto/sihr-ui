import { z } from "zod";

/**
 * Company code (PRD 3.9): 4-12 ASCII letters/digits, case-insensitive. The backend stores it
 * upper-case; the client normalises the same way so the remembered code matches.
 */
export const COMPANY_CODE_RE = /^[A-Za-z0-9]{4,12}$/;

export function normalizeCompanyCode(value: string): string {
  return value.trim().toUpperCase();
}

export function isValidCompanyCode(value: string): boolean {
  return COMPANY_CODE_RE.test(value.trim());
}

export const companyCodeSchema = z
  .string()
  .trim()
  .min(1, "Company code is required")
  .regex(COMPANY_CODE_RE, "Use 4-12 letters or digits (no spaces or symbols)")
  .transform(normalizeCompanyCode);

/** Mirrors the backend password policy: 8-72 chars with at least one letter and one digit. */
export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters")
  .regex(/[A-Za-z]/, "Password must contain a letter")
  .regex(/\d/, "Password must contain a digit");

export const emailSchema = z.email("Enter a valid email address").max(255);

/** Shift times "HH:MM" (24h), as validated by the backend `hhmm` tag. */
export const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** "#RRGGBB" as validated by the backend `hexcolor6` tag. */
export const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

/** Master-data / shift / plan codes use the backend `alphanum` tag. */
export const codeSchema = z
  .string()
  .trim()
  .min(1, "Code is required")
  .max(50)
  .regex(/^[A-Za-z0-9]+$/, "Letters and digits only");
