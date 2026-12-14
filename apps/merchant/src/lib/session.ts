import type { LoginOutput } from "@hr/api/merchant";
import { normalizeCompanyCode } from "@hr/core/validation";
import { isPortalRole } from "./permissions";

const COMPANY_CODE_KEY = "hr.merchant.companyCode";

/** The company code remembered after the first successful login (PRD 3.9). */
export function readRememberedCompanyCode(): string {
  try {
    return window.localStorage.getItem(COMPANY_CODE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function rememberCompanyCode(code: string): void {
  try {
    window.localStorage.setItem(COMPANY_CODE_KEY, normalizeCompanyCode(code));
  } catch {
    // ignore
  }
}

export function forgetCompanyCode(): void {
  try {
    window.localStorage.removeItem(COMPANY_CODE_KEY);
  } catch {
    // ignore
  }
}

/** Code to prefill: a link's `?company=` wins over the remembered one. */
export function initialCompanyCode(fromLink: string | null, remembered: string): string {
  const v = (fromLink ?? "").trim();
  return v ? normalizeCompanyCode(v) : remembered;
}

export type LoginDecision = { ok: true } | { ok: false; reason: "employee_role" };

/**
 * Only tenant_admin / hr / manager may use the web portal. An employee-role login is refused
 * client-side (and its fresh session revoked) with a pointer to the mobile app.
 */
export function decideLogin(out: Pick<LoginOutput, "user">): LoginDecision {
  return isPortalRole(out.user.role) ? { ok: true } : { ok: false, reason: "employee_role" };
}
