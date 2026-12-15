/** Helpers and form schemas of the statutory (BPJS + PPh 21) payroll screens (PRD stage 4). */
import { z } from "zod";
import { isCivilDate } from "@hr/core/dates";
import type { MessageKey } from "@hr/core/i18n";
import {
  BPJS_PROGRAMS,
  PTKP_STATUSES,
  type BracketInput,
  type PtkpValueOutput,
  type RunOutput,
  type StatutorySettingsInput,
  type StatutorySettingsOutput,
} from "@hr/api/merchant";

// ---- Run warnings ----

/** Warning codes that stop an approval (the backend answers 409 for them as well). */
export const BLOCKING_WARNING_CODES: readonly string[] = [
  "tax_table_missing",
  "rules_unconfirmed",
  "rates_missing",
];
/** Informational statutory codes; the run can still be approved. */
export const INFO_WARNING_CODES: readonly string[] = [
  "tax_overpaid",
  "tax_profile_missing",
  "ytd_incomplete",
];

export function isBlockingWarning(code: string): boolean {
  return BLOCKING_WARNING_CODES.includes(code);
}

export function isStatutoryWarning(code: string): boolean {
  return isBlockingWarning(code) || INFO_WARNING_CODES.includes(code);
}

/** Human text of a statutory warning code, or null for the other codes (the message is shown). */
export function warningTextKey(code: string): MessageKey | null {
  return isStatutoryWarning(code) ? (`payroll.warning.code.${code}` as MessageKey) : null;
}

/** The blocking warnings of a run; Approve stays disabled while there are any. */
export function blockingWarnings(run: Pick<RunOutput, "warnings">): RunOutput["warnings"] {
  return run.warnings.filter((w) => isBlockingWarning(w.code));
}

export function approveBlocked(run: Pick<RunOutput, "warnings">): boolean {
  return blockingWarnings(run).length > 0;
}

// ---- Dates, numbers ----

/** Rules are effective dated and always start on the 1st of a month. */
export function isFirstOfMonth(value: string): boolean {
  return isCivilDate(value) && value.endsWith("-01");
}

const firstOfMonth = z
  .string()
  .trim()
  .refine(isFirstOfMonth, "Pick the 1st of a month (YYYY-MM-01)");
const percent = z.number({ error: "Enter a number" }).min(0, "At least 0").max(100, "At most 100");
const wholeRupiah = z
  .number({ error: "Enter an amount" })
  .int("Whole rupiah only")
  .min(0, "At least 0");

// ---- Settings ----

export const statutorySettingsSchema = z.object({
  statutoryEnabled: z.boolean(),
  jkkRatePercent: z.number({ error: "Pick a risk class" }),
  includeEmployerBpjsAsTaxable: z.boolean(),
  nonNpwpSurchargeEnabled: z.boolean(),
  nonNpwpSurchargePercent: percent,
  biayaJabatanPercent: percent,
  biayaJabatanMonthlyCap: wholeRupiah,
  /** empty = no floor */
  umkFloor: z
    .string()
    .trim()
    .refine((v) => /^\d*$/.test(v), "Digits only"),
});
export type StatutorySettingsValues = z.infer<typeof statutorySettingsSchema>;

export function settingsToValues(s: StatutorySettingsOutput): StatutorySettingsValues {
  return {
    statutoryEnabled: s.statutoryEnabled,
    jkkRatePercent: s.jkkRatePercent,
    includeEmployerBpjsAsTaxable: s.includeEmployerBpjsAsTaxable,
    nonNpwpSurchargeEnabled: s.nonNpwpSurchargeEnabled,
    nonNpwpSurchargePercent: s.nonNpwpSurchargePercent,
    biayaJabatanPercent: s.biayaJabatanPercent,
    biayaJabatanMonthlyCap: s.biayaJabatanMonthlyCap,
    umkFloor: s.umkFloor === null ? "" : String(s.umkFloor),
  };
}

export function settingsPayload(v: StatutorySettingsValues): StatutorySettingsInput {
  return {
    statutoryEnabled: v.statutoryEnabled,
    jkkRatePercent: v.jkkRatePercent,
    includeEmployerBpjsAsTaxable: v.includeEmployerBpjsAsTaxable,
    nonNpwpSurchargeEnabled: v.nonNpwpSurchargeEnabled,
    nonNpwpSurchargePercent: v.nonNpwpSurchargePercent,
    biayaJabatanPercent: v.biayaJabatanPercent,
    biayaJabatanMonthlyCap: v.biayaJabatanMonthlyCap,
    umkFloor: v.umkFloor === "" ? null : Number(v.umkFloor),
  };
}

// ---- Rates ----

export const rateSchema = z.object({
  program: z.enum(BPJS_PROGRAMS),
  effectiveFrom: firstOfMonth,
  employeePercent: percent,
  employerPercent: percent,
  /** 0 = no cap */
  wageCap: wholeRupiah,
  note: z.string().trim().max(255, "At most 255 characters"),
});
export type RateValues = z.infer<typeof rateSchema>;

// ---- Brackets ----

const digits = (message: string) => z.string().trim().regex(/^\d+$/, message);

export const bracketsSchema = z
  .object({
    effectiveFrom: firstOfMonth,
    brackets: z
      .array(
        z.object({
          lowerBound: digits("Whole rupiah"),
          /** empty on the last bracket */
          upperBound: z
            .string()
            .trim()
            .refine((v) => /^\d*$/.test(v), "Whole rupiah"),
          ratePercent: z
            .string()
            .trim()
            .refine((v) => /^\d+(\.\d+)?$/.test(v) && Number(v) <= 100, "0 to 100"),
        }),
      )
      .min(1, "Add at least one bracket")
      .max(20, "At most 20 brackets"),
  })
  .superRefine((v, ctx) => {
    v.brackets.forEach((b, i) => {
      const last = i === v.brackets.length - 1;
      if (b.upperBound === "") {
        if (!last)
          ctx.addIssue({
            code: "custom",
            path: ["brackets", i, "upperBound"],
            message: "Only the last bracket has no upper bound",
          });
      } else if (Number(b.upperBound) <= Number(b.lowerBound)) {
        ctx.addIssue({
          code: "custom",
          path: ["brackets", i, "upperBound"],
          message: "Must be above the lower bound",
        });
      }
    });
  });
export type BracketsValues = z.infer<typeof bracketsSchema>;

export function bracketsToValues(
  effectiveFrom: string,
  brackets: readonly BracketInput[],
): BracketsValues {
  return {
    effectiveFrom,
    brackets: brackets.map((b) => ({
      lowerBound: String(b.lowerBound),
      upperBound: b.upperBound === null ? "" : String(b.upperBound),
      ratePercent: String(b.ratePercent),
    })),
  };
}

export function bracketsPayload(v: BracketsValues): {
  effectiveFrom: string;
  brackets: BracketInput[];
} {
  return {
    effectiveFrom: v.effectiveFrom,
    brackets: v.brackets.map((b) => ({
      lowerBound: Number(b.lowerBound),
      upperBound: b.upperBound === "" ? null : Number(b.upperBound),
      ratePercent: Number(b.ratePercent),
    })),
  };
}

// ---- PTKP ----

export const ptkpSchema = z.object({
  effectiveFrom: firstOfMonth,
  values: z.array(
    z.object({
      annualAmount: z
        .number({ error: "Enter an amount" })
        .int("Whole rupiah only")
        .min(1, "At least 1"),
    }),
  ),
});
export type PtkpValues = z.infer<typeof ptkpSchema>;

export function ptkpToValues(
  effectiveFrom: string,
  values: readonly Pick<PtkpValueOutput, "status" | "annualAmount">[],
): PtkpValues {
  return {
    effectiveFrom,
    values: PTKP_STATUSES.map((status) => ({
      annualAmount: values.find((x) => x.status === status)?.annualAmount ?? 0,
    })),
  };
}

// ---- Tax profile ----

export const TAX_NUMBER_RE = /^\d{15,16}$/;

/** Keeps digits only (the tax number input never accepts anything else). */
export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export const taxProfileSchema = z.object({
  ptkpStatus: z.enum(PTKP_STATUSES, { error: "Pick a PTKP status" }),
  taxNumber: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d+$/.test(v), "Digits only")
    .refine((v) => v === "" || TAX_NUMBER_RE.test(v), "15 or 16 digits"),
  taxEnabled: z.boolean(),
  bpjsKesehatan: z.boolean(),
  bpjsJht: z.boolean(),
  bpjsJp: z.boolean(),
});
export type TaxProfileValues = z.infer<typeof taxProfileSchema>;

// ---- TER import ----

export type TerImportError = "file" | "date";

/** The import needs a CSV file and an effective date on the 1st of a month. */
export function validateTerImportInput(
  file: File | null,
  effectiveFrom: string,
): TerImportError | null {
  if (!file) return "file";
  return isFirstOfMonth(effectiveFrom) ? null : "date";
}
